//! Type-check each module's inner layers without linking the web or database crates.
//! This also catches fully qualified paths, aliases and imports through re-exports.
use std::{
    fs,
    io::Write,
    path::Path,
    process::{Command, Stdio},
};

fn layer(owner: &Path, name: &str) -> String {
    [
        owner.join(format!("{name}.rs")),
        owner.join(name).join("mod.rs"),
    ]
    .into_iter()
    .find(|path| path.is_file())
    .map(|path| format!("#[path = {path:?}] pub(crate) mod {name};"))
    .unwrap_or_default()
}

fn check(owner: &str, source: &str) {
    let mut compiler = Command::new("rustc")
        .args([
            "--edition=2024",
            "--crate-type=lib",
            "--emit=metadata",
            "-o",
            "-",
            "-",
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .expect("start rustc");
    compiler
        .stdin
        .take()
        .unwrap()
        .write_all(source.as_bytes())
        .unwrap();
    let result = compiler.wait_with_output().unwrap();
    assert!(
        result.status.success(),
        "{owner} must compile in isolation:\n{}",
        String::from_utf8_lossy(&result.stderr)
    );
}

#[test]
fn inner_layers_only_depend_on_their_own_module_and_shared_policies() {
    let src = Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
    let shared = src.join("shared");
    let shared_domain = layer(&shared, "domain");
    let shared_application = layer(&shared, "application");
    let shared_core = format!("mod shared {{ {shared_domain} {shared_application} }}");
    check(
        "shared domain",
        &format!("mod shared {{ {shared_domain} }}"),
    );
    check("shared application", &shared_core);
    let mut applications = 0;
    for entry in fs::read_dir(src.join("modules")).unwrap() {
        let path = entry.unwrap().path();
        if !path.is_dir() {
            continue;
        }
        let name = path.file_name().unwrap().to_str().unwrap();
        let domain = layer(&path, "domain");
        let application = layer(&path, "application");
        if !domain.is_empty() {
            check(
                name,
                &format!(
                    "mod shared {{ {shared_domain} }} mod modules {{ mod {name} {{ {domain} }} }}"
                ),
            );
        }
        if !application.is_empty() {
            applications += 1;
            check(
                name,
                &format!("{shared_core} mod modules {{ mod {name} {{ {domain} {application} }} }}"),
            );
        }
    }
    assert!(applications > 0, "no application modules found");
}
