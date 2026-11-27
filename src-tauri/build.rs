fn main() {
    println!("cargo:rustc-link-arg=-mmacosx-version-min=14.0");
    let swift_linker = swift_rs::SwiftLinker::new("14.0")
        .with_package("RecordItNative", "./swift-lib/");
    swift_linker.link();
    // Newer Xcode/SwiftPM (swiftbuild) writes products to out/Products/<Config>
    // instead of <triple>/<config>, which swift-rs doesn't search.
    let out_dir = std::env::var("OUT_DIR").unwrap();
    let profile = if std::env::var("DEBUG").as_deref() == Ok("true") { "Debug" } else { "Release" };
    println!("cargo:rustc-link-search=native={}/swift-rs/RecordItNative/out/Products/{}", out_dir, profile);
    // In Release, swiftbuild leaves the SwiftRs runtime (retain_object/release_object)
    // as a separate object instead of merging it into libRecordItNative.a.
    let swift_rs_obj = format!("{}/swift-rs/RecordItNative/out/Products/{}/SwiftRs.o", out_dir, profile);
    if profile == "Release" && std::path::Path::new(&swift_rs_obj).exists() {
        println!("cargo:rustc-link-arg={}", swift_rs_obj);
    }
    tauri_build::build();
}
