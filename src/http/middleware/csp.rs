use spatie_csp::{Directive, Error, Keyword, Policy, Preset, Scheme};

#[derive(Debug, Clone, Copy, Default)]
pub struct WorkbenchCspPreset;

impl Preset for WorkbenchCspPreset {
    fn configure(&self, policy: &mut Policy, nonce: Option<&str>) -> Result<(), Error> {
        policy.add_many(Directive::Base, [Keyword::Self_.into()])?;
        policy.add_many(Directive::Default, [Keyword::Self_.into()])?;
        policy.add_many(Directive::Object, [Keyword::None.into()])?;
        policy.add_many(Directive::FrameAncestors, [Keyword::Self_.into()])?;
        policy.add_many(Directive::FormAction, [Keyword::Self_.into()])?;

        policy.add_many(
            Directive::Script,
            [
                Keyword::Self_.into(),
                "https://www.googletagmanager.com".into(),
                "https://www.clarity.ms".into(),
                "https://*.clarity.ms".into(),
            ],
        )?;
        policy.add_nonce(Directive::Script, nonce)?;

        policy.add_many(
            Directive::Style,
            [
                Keyword::Self_.into(),
                Keyword::UnsafeInline.into(),
                "https://fonts.bunny.net".into(),
            ],
        )?;

        policy.add_many(
            Directive::Font,
            [
                Keyword::Self_.into(),
                Scheme::DATA.into(),
                "https://fonts.bunny.net".into(),
            ],
        )?;

        policy.add_many(
            Directive::Img,
            [
                Keyword::Self_.into(),
                Scheme::DATA.into(),
                Scheme::BLOB.into(),
                Scheme::HTTPS.into(),
            ],
        )?;

        policy.add_many(
            Directive::Connect,
            [
                Keyword::Self_.into(),
                "https://www.google-analytics.com".into(),
                "https://*.google-analytics.com".into(),
                "https://*.analytics.google.com".into(),
                "https://www.googletagmanager.com".into(),
                "https://www.clarity.ms".into(),
                "https://*.clarity.ms".into(),
            ],
        )?;

        policy.add_many(Directive::Worker, [Keyword::Self_.into(), Scheme::BLOB.into()])?;

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use spatie_csp::Policy;

    use super::WorkbenchCspPreset;

    #[test]
    fn builds_valid_policy_with_script_nonce_and_inline_styles() {
        let mut policy = Policy::new();
        policy
            .preset(&WorkbenchCspPreset, Some("dGVzdC1ub25jZS12YWx1ZQ=="))
            .expect("preset configures cleanly");
        let rendered = policy.to_string();
        assert!(rendered.contains("script-src 'self' https://www.googletagmanager.com"));
        assert!(rendered.contains("'nonce-dGVzdC1ub25jZS12YWx1ZQ=='"));
        assert!(rendered.contains("style-src 'self' 'unsafe-inline' https://fonts.bunny.net"));
        assert!(rendered.contains("object-src 'none'"));
    }
}
