use serde::{Deserialize, Serialize};
use serde_json::json;
use std::fs;
use std::path::Path;
use std::process::Command;
use crate::state::AppState;

#[derive(Debug, Serialize, Deserialize)]
pub struct RecordingFile {
    pub name: String,
    pub path: String,
    pub size: u64,
    pub modified: u64,
}

#[tauri::command]
pub fn list_recordings(state: tauri::State<AppState>) -> Result<String, String> {
    let folder = state.effective_folder()?;
    let path = Path::new(&folder);

    if !path.exists() {
        return Ok(json!({"success": true, "data": []}).to_string());
    }

    let mut files = Vec::new();
    let entries = fs::read_dir(path).map_err(|e| e.to_string())?;

    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() {
            if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
                if ext == "mov" || ext == "m4a" || ext == "mp4" {
                    if let Ok(metadata) = entry.metadata() {
                        let modified = metadata.modified()
                            .ok()
                            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(0);

                        files.push(RecordingFile {
                            name: entry.file_name().to_string_lossy().to_string(),
                            path: path.to_string_lossy().to_string(),
                            size: metadata.len(),
                            modified,
                        });
                    }
                }
            }
        }
    }

    // Sort by modified date, newest first
    files.sort_by(|a, b| b.modified.cmp(&a.modified));

    let response = json!({"success": true, "data": files});
    Ok(response.to_string())
}

#[tauri::command]
pub fn rename_recording(old_path: String, new_name: String) -> Result<String, String> {
    let path = Path::new(&old_path);
    let parent = path.parent().ok_or("Invalid path")?;
    let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");

    let new_filename = if new_name.ends_with(&format!(".{}", ext)) || ext.is_empty() {
        new_name
    } else {
        format!("{}.{}", new_name, ext)
    };

    let new_path = parent.join(&new_filename);
    fs::rename(&old_path, &new_path).map_err(|e| e.to_string())?;

    Ok(json!({"success": true, "data": new_path.to_string_lossy().to_string()}).to_string())
}

#[tauri::command]
pub fn delete_recording(path: String) -> Result<String, String> {
    use swift_rs::SRString;
    let sr_path = SRString::from(path.as_str());
    let result = swift_rs::autoreleasepool!({
        let s = unsafe { crate::ffi::trash_file(&sr_path) };
        s.to_string()
    });
    // Parse the response to check success
    let data: serde_json::Value = serde_json::from_str(&result).map_err(|e| e.to_string())?;
    if data.get("success").and_then(|v| v.as_bool()).unwrap_or(false) {
        Ok(json!({"success": true}).to_string())
    } else {
        Err(data.get("error").and_then(|v| v.as_str()).unwrap_or("Failed to move to trash").to_string())
    }
}

#[tauri::command]
pub fn open_recording(path: String) -> Result<(), String> {
    open::that(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn reveal_in_finder(path: String) -> Result<(), String> {
    Command::new("open")
        .arg("-R")
        .arg(&path)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn set_recordings_folder(path: String, state: tauri::State<AppState>) -> Result<String, String> {
    // Create folder if it doesn't exist
    let folder_path = Path::new(&path);
    if !folder_path.exists() {
        fs::create_dir_all(folder_path).map_err(|e| e.to_string())?;
    }

    let mut folder = state.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?;
    *folder = path;
    // Projects live inside the base folder, so changing it resets the active project.
    *state.active_project.lock().map_err(|_| "Mutex error".to_string())? = None;
    Ok(json!({"success": true}).to_string())
}

#[tauri::command]
pub fn get_recordings_folder(state: tauri::State<AppState>) -> Result<String, String> {
    let folder = state.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?;
    Ok(json!({"success": true, "data": folder.clone()}).to_string())
}

// ============================================
// Projects: subfolders of the recordings folder
// ============================================

fn sanitize_project_name(name: &str) -> Result<String, String> {
    let clean: String = name
        .trim()
        .chars()
        .filter(|c| !matches!(c, '/' | '\\' | ':' | '\0'))
        .collect();
    let clean = clean.trim().trim_start_matches('.').to_string();
    if clean.is_empty() {
        return Err("Project name is empty or invalid".to_string());
    }
    Ok(clean)
}

#[tauri::command]
pub fn list_projects(state: tauri::State<AppState>) -> Result<String, String> {
    let base = state.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?.clone();
    let active = state.active_project.lock().map_err(|_| "Mutex error".to_string())?.clone();
    let mut projects: Vec<String> = fs::read_dir(&base)
        .map(|entries| {
            entries
                .flatten()
                .filter(|e| e.path().is_dir())
                .map(|e| e.file_name().to_string_lossy().to_string())
                .filter(|n| !n.starts_with('.'))
                .collect()
        })
        .unwrap_or_default();
    projects.sort_by_key(|n| n.to_lowercase());
    Ok(json!({"success": true, "data": {"projects": projects, "active": active}}).to_string())
}

#[tauri::command]
pub fn create_project(name: String, state: tauri::State<AppState>) -> Result<String, String> {
    let name = sanitize_project_name(&name)?;
    let base = state.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?.clone();
    fs::create_dir_all(Path::new(&base).join(&name)).map_err(|e| e.to_string())?;
    *state.active_project.lock().map_err(|_| "Mutex error".to_string())? = Some(name.clone());
    Ok(json!({"success": true, "data": name}).to_string())
}

/// Pass an empty name to go back to the default (base) folder.
#[tauri::command]
pub fn set_active_project(name: String, state: tauri::State<AppState>) -> Result<String, String> {
    let value = if name.trim().is_empty() {
        None
    } else {
        let name = sanitize_project_name(&name)?;
        let base = state.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?.clone();
        if !Path::new(&base).join(&name).is_dir() {
            return Err(format!("Project not found: {}", name));
        }
        Some(name)
    };
    *state.active_project.lock().map_err(|_| "Mutex error".to_string())? = value;
    Ok(json!({"success": true, "data": state.effective_folder()?}).to_string())
}
