use std::sync::Mutex;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct AppState {
    pub recordings_folder: Mutex<String>,
    /// Name of the active project (a subfolder of `recordings_folder`), or None for the default folder.
    pub active_project: Mutex<Option<String>>,
}

impl AppState {
    /// Folder new recordings go to: the active project's folder, else the base folder.
    pub fn effective_folder(&self) -> Result<String, String> {
        let base = self.recordings_folder.lock().map_err(|_| "Mutex error".to_string())?.clone();
        let project = self.active_project.lock().map_err(|_| "Mutex error".to_string())?.clone();
        Ok(match project {
            Some(p) => std::path::Path::new(&base).join(p).to_string_lossy().to_string(),
            None => base,
        })
    }
}

impl Default for AppState {
    fn default() -> Self {
        let home = dirs::home_dir().unwrap_or_default();
        let default_folder = home.join("Movies").join("RecordIt");
        Self {
            recordings_folder: Mutex::new(default_folder.to_string_lossy().to_string()),
            active_project: Mutex::new(None),
        }
    }
}
