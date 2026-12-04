use laravel::http::UploadedFile;
use laravel::validation::InvalidInput;

const MAX_IMAGE_BYTES: u64 = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES: &[&str] = &[
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
];

pub async fn store_uploaded_image(
    file: &UploadedFile,
    directory: &str,
    field_name: &'static str,
) -> laravel::Result<String> {
    if file.size() == 0 {
        return Err(InvalidInput::new()
            .with(field_name, "The uploaded image file is empty.")
            .into());
    }

    if file.size() > MAX_IMAGE_BYTES {
        return Err(InvalidInput::new()
            .with(field_name, "Image must not exceed 5 MB.")
            .into());
    }

    let is_valid_image = file
        .content_type()
        .is_some_and(|mime| ALLOWED_IMAGE_MIMES.contains(&mime));

    if !is_valid_image {
        return Err(InvalidInput::new()
            .with(field_name, "Please upload a valid PNG, JPEG, WebP, GIF, or AVIF image.")
            .into());
    }

    let relative_path = file.store(directory).disk("public").await?;
    Ok(format!("/storage/{}", relative_path.trim_start_matches('/')))
}

pub fn resolve_public_media_url(raw: Option<&str>) -> Option<String> {
    let trimmed = raw.map(str::trim).filter(|s| !s.is_empty())?;
    if trimmed.starts_with("http://") || trimmed.starts_with("https://") || trimmed.starts_with('/') {
        Some(trimmed.to_string())
    } else {
        Some(format!("/storage/{trimmed}"))
    }
}
