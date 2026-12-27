//! The five colour presets every box is drawn with. Colours are `0xRRGGBB`.

/// One colour preset.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Theme {
    /// The preset's name in the settings' translation keys.
    pub key: &'static str,
    /// The box behind the text.
    pub panel: u32,
    /// The bar on a box's left edge, titles and search outlines.
    pub accent: u32,
    pub text: u32,
    /// Labels and other quieter text.
    pub muted: u32,
    /// Alerts.
    pub warn: u32,
}

pub const THEMES: [Theme; 5] = [
    Theme {
        key: "ember",
        panel: 0x1B1512,
        accent: 0xE8743B,
        text: 0xF6EDE6,
        muted: 0xCDB7A9,
        warn: 0xFF9A85,
    },
    Theme {
        key: "oxide_red",
        panel: 0x1D1312,
        accent: 0xD9614A,
        text: 0xF7EAE7,
        muted: 0xD2B3AD,
        warn: 0xFFB08A,
    },
    Theme {
        key: "weathered_teal",
        panel: 0x101A1A,
        accent: 0x4FB3A5,
        text: 0xE8F4F1,
        muted: 0xA9C6C0,
        warn: 0xFFA78C,
    },
    Theme {
        key: "charcoal",
        panel: 0x161616,
        accent: 0xB9B1A8,
        text: 0xF2F0ED,
        muted: 0xBDB8B2,
        warn: 0xFF9F8C,
    },
    Theme {
        key: "pale_steel",
        panel: 0x141920,
        accent: 0x9DB8D2,
        text: 0xEDF3F9,
        muted: 0xB4C2D0,
        warn: 0xFFA99A,
    },
];

/// `rgb` with an opacity from 0 to 1, as the draw calls take it.
pub fn argb(rgb: u32, opacity: f32) -> u32 {
    let alpha = (opacity.clamp(0.0, 1.0) * 255.0).round() as u32;
    alpha << 24 | (rgb & 0x00FF_FFFF)
}

pub fn opaque(rgb: u32) -> u32 {
    argb(rgb, 1.0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::settings::DEFAULT_OPACITY;

    fn channels(rgb: u32) -> [f32; 3] {
        [16, 8, 0].map(|shift| (rgb >> shift & 0xFF) as f32 / 255.0)
    }

    fn luminance(c: [f32; 3]) -> f32 {
        let [r, g, b] = c.map(|v| if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) });
        0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    /// WCAG contrast of `ink` on `panel` drawn at the default opacity over `world`.
    fn contrast(ink: u32, panel: u32, world: u32) -> f32 {
        let (p, w) = (channels(panel), channels(world));
        let a = DEFAULT_OPACITY as f32 / 100.0;
        let behind = std::array::from_fn(|i| p[i] * a + w[i] * (1.0 - a));
        let (x, y) = (luminance(channels(ink)), luminance(behind));
        (x.max(y) + 0.05) / (x.min(y) + 0.05)
    }

    #[test]
    fn text_reads_on_snow_and_at_night() {
        for theme in THEMES {
            for world in [0xFFFFFF, 0x000000] {
                for (name, ink) in [("text", theme.text), ("muted", theme.muted), ("warn", theme.warn)] {
                    let ratio = contrast(ink, theme.panel, world);
                    assert!(ratio >= 4.5, "{} {name} on {world:06X}: {ratio:.2}", theme.key);
                }
            }
        }
    }

    #[test]
    fn argb_keeps_the_colour_and_sets_the_opacity() {
        assert_eq!(argb(0x123456, 1.0), 0xFF12_3456);
        assert_eq!(argb(0x123456, 0.0), 0x0012_3456);
        assert_eq!(argb(0xFF12_3456, 0.5), 0x8012_3456);
        assert_eq!(argb(0x123456, 7.0), 0xFF12_3456);
    }
}
