use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::time::Duration;

/// Probes `GET /up` on `127.0.0.1:{port}` over a plain TCP socket without booting Tokio.
#[must_use]
pub fn probe_local_http_up(port: u16) -> bool {
    probe_http_addr(SocketAddr::from(([127, 0, 0, 1], port)))
}

#[must_use]
pub fn probe_http_addr(addr: SocketAddr) -> bool {
    let timeout = Duration::from_secs(3);
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, timeout) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(timeout));
    let _ = stream.set_write_timeout(Some(timeout));

    if stream
        .write_all(b"GET /up HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
        .is_err()
    {
        return false;
    }

    let mut buf = [0_u8; 64];
    let Ok(read) = stream.read(&mut buf) else {
        return false;
    };
    let head = std::str::from_utf8(&buf[..read]).unwrap_or("");
    head.starts_with("HTTP/1.1 200") || head.starts_with("HTTP/1.0 200")
}

/// Checks whether `/proc/1/cmdline` contains `needle` when NUL separators are normalized to spaces.
#[must_use]
pub fn probe_pid1_cmdline(needle: &str) -> bool {
    let Ok(raw) = std::fs::read("/proc/1/cmdline") else {
        return false;
    };
    cmdline_matches(&raw, needle)
}

#[must_use]
pub fn cmdline_matches(raw_cmdline: &[u8], needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    let normalized: String = raw_cmdline
        .iter()
        .map(|&b| if b == 0 { ' ' } else { char::from(b) })
        .collect();
    normalized.contains(needle)
}

#[cfg(test)]
mod tests {
    use std::io::{Read, Write};
    use std::net::TcpListener;
    use std::thread;

    use super::{cmdline_matches, probe_http_addr};

    #[test]
    fn cmdline_matches_nul_separated_worker_invocation() {
        let raw = b"/usr/local/bin/notakrista-rust\0schedule:work\0";
        assert!(cmdline_matches(raw, "schedule:work"));
        assert!(!cmdline_matches(raw, "queue:work"));
        assert!(!cmdline_matches(raw, ""));
    }

    #[test]
    fn probe_http_addr_accepts_200_and_rejects_503_or_closed_port() {
        let ok_listener = TcpListener::bind("127.0.0.1:0").expect("bind 200 listener");
        let ok_addr = ok_listener.local_addr().expect("ok local_addr");
        let ok_handle = thread::spawn(move || {
            let (mut sock, _) = ok_listener.accept().expect("accept ok");
            let mut req = [0_u8; 256];
            let _ = sock.read(&mut req);
            sock.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok")
                .expect("write 200");
        });
        assert!(probe_http_addr(ok_addr));
        ok_handle.join().expect("join ok thread");

        let err_listener = TcpListener::bind("127.0.0.1:0").expect("bind 503 listener");
        let err_addr = err_listener.local_addr().expect("err local_addr");
        let err_handle = thread::spawn(move || {
            let (mut sock, _) = err_listener.accept().expect("accept 503");
            let mut req = [0_u8; 256];
            let _ = sock.read(&mut req);
            sock.write_all(b"HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\n\r\n")
                .expect("write 503");
        });
        assert!(!probe_http_addr(err_addr));
        err_handle.join().expect("join 503 thread");

        // Closed port after listener drops returns false cleanly
        assert!(!probe_http_addr(err_addr));
    }
}
