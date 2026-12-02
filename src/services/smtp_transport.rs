use laravel::mail::{Email, SentMessage, Transport};
use lettre::address::{Address as LettreAddress, Envelope};
use lettre::transport::smtp::authentication::Credentials;
use lettre::transport::smtp::extension::ClientId;
use lettre::{AsyncSmtpTransport, AsyncTransport, Tokio1Executor};

use crate::config::services::SmtpConfig;

#[derive(Debug, thiserror::Error)]
#[error("{0}")]
pub struct SmtpError(pub String);

#[derive(Clone)]
pub struct SmtpMailer {
    transport: AsyncSmtpTransport<Tokio1Executor>,
}

fn non_null_opt(val: Option<&str>) -> Option<&str> {
    val.map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("null"))
}

impl SmtpMailer {
    pub fn from_config(cfg: &SmtpConfig) -> laravel::Result<Self> {
        if let Some(url) = non_null_opt(cfg.url.as_deref()) {
            let mut builder = AsyncSmtpTransport::<Tokio1Executor>::from_url(url)
                .map_err(|e| SmtpError(format!("invalid MAIL_URL for smtp transport: {e}")))?;
            if let Some(ehlo) = non_null_opt(cfg.ehlo_domain.as_deref()) {
                builder = builder.hello_name(ClientId::Domain(ehlo.to_string()));
            }
            return Ok(Self {
                transport: builder.build(),
            });
        }

        let host = non_null_opt(cfg.host.as_deref()).unwrap_or("127.0.0.1");
        let port = cfg.port.unwrap_or(587);
        let scheme = non_null_opt(cfg.scheme.as_deref())
            .map(str::to_ascii_lowercase)
            .unwrap_or_default();

        let has_credentials = non_null_opt(cfg.username.as_deref()).is_some();

        let mut builder = if scheme == "smtps" || port == 465 {
            AsyncSmtpTransport::<Tokio1Executor>::relay(host)
                .map_err(|e| SmtpError(format!("smtp implicit TLS relay error: {e}")))?
        } else if scheme == "plain"
            || (!has_credentials && matches!(host, "127.0.0.1" | "localhost") && port != 587)
        {
            AsyncSmtpTransport::<Tokio1Executor>::builder_dangerous(host)
        } else {
            AsyncSmtpTransport::<Tokio1Executor>::starttls_relay(host)
                .map_err(|e| SmtpError(format!("smtp STARTTLS relay error: {e}")))?
        };

        builder = builder.port(port);

        if let Some(username) = non_null_opt(cfg.username.as_deref()) {
            let password = non_null_opt(cfg.password.as_deref()).unwrap_or("").to_string();
            builder = builder.credentials(Credentials::new(username.to_string(), password));
        }

        if let Some(ehlo) = non_null_opt(cfg.ehlo_domain.as_deref()) {
            builder = builder.hello_name(ClientId::Domain(ehlo.to_string()));
        }

        Ok(Self {
            transport: builder.build(),
        })
    }
}

impl Transport for SmtpMailer {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        let sender: LettreAddress = email
            .from()
            .email()
            .parse()
            .map_err(|e| SmtpError(format!("invalid MAIL_FROM_ADDRESS: {e}")))?;

        let mut recipients: Vec<LettreAddress> = Vec::new();
        for addr in email
            .to()
            .iter()
            .chain(email.cc().iter())
            .chain(email.bcc().iter())
        {
            let parsed: LettreAddress = addr
                .email()
                .parse()
                .map_err(|e| SmtpError(format!("invalid recipient email `{}`: {e}", addr.email())))?;
            if !recipients.contains(&parsed) {
                recipients.push(parsed);
            }
        }

        let envelope = Envelope::new(Some(sender), recipients)
            .map_err(|e| SmtpError(format!("invalid SMTP envelope: {e}")))?;

        let raw_mime = email.to_mime().await?;

        let response = self
            .transport
            .send_raw(&envelope, &raw_mime)
            .await
            .map_err(|e| SmtpError(format!("SMTP send failed: {e}")))?;

        let msg_id = response.first_line().unwrap_or("").trim().to_string();
        if msg_id.is_empty() {
            Ok(SentMessage::default())
        } else {
            Ok(SentMessage::new(msg_id))
        }
    }
}
