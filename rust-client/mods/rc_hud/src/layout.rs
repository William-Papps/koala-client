//! Where a box goes: a share of the room the screen leaves beside it, so it stays on screen at
//! every window size and GUI scale.

/// The gap kept from the screen's edges, in GUI pixels.
const EDGE: f32 = 2.0;

/// The top-left corner of a `size` box, `percent` of the way across and down the free room.
pub fn place(screen: [f32; 2], size: [f32; 2], percent: [f64; 2]) -> [f32; 2] {
    std::array::from_fn(|i| {
        let room = (screen[i] - size[i] - 2.0 * EDGE).max(0.0);
        EDGE + (room * (percent[i].clamp(0.0, 100.0) / 100.0) as f32).round()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_box_reaches_each_edge_and_never_leaves_the_screen() {
        let (screen, size) = ([640.0, 360.0], [100.0, 20.0]);
        assert_eq!(place(screen, size, [0.0, 0.0]), [2.0, 2.0]);
        assert_eq!(place(screen, size, [100.0, 100.0]), [538.0, 338.0]);
        assert_eq!(place(screen, size, [50.0, 50.0]), [270.0, 170.0]);
        assert_eq!(place(screen, size, [250.0, -9.0]), [538.0, 2.0]);
    }

    #[test]
    fn a_box_wider_than_the_screen_starts_at_the_edge() {
        assert_eq!(place([80.0, 60.0], [100.0, 20.0], [100.0, 0.0]), [2.0, 2.0]);
    }
}
