//! The session timer: how long you have been on this server or world.

/// `0:07`, `12:05` or `1:02:03`.
pub fn format(millis: u64) -> String {
    let seconds = millis / 1000;
    let (h, m, s) = (seconds / 3600, seconds / 60 % 60, seconds % 60);
    if h > 0 { format!("{h}:{m:02}:{s:02}") } else { format!("{m}:{s:02}") }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn times_read_as_a_clock() {
        assert_eq!(format(0), "0:00");
        assert_eq!(format(999), "0:00");
        assert_eq!(format(7_000), "0:07");
        assert_eq!(format(725_000), "12:05");
        assert_eq!(format(3_599_999), "59:59");
        assert_eq!(format(3_723_000), "1:02:03");
        assert_eq!(format(90_000_000), "25:00:00");
    }
}
