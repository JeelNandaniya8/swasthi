//! The picture by the clock: a small sun on its way across the day, or a moon at night.
pub const SIDE: u32 = 64;

/// Red, green, blue and how solid, for every dot, row by row.
pub fn picture(hour: f32) -> Vec<u8> {
    let side = SIDE as f32;
    let night = !(6.0..19.0).contains(&hour);
    let share = if night { 0.5 } else { ((hour - 5.0) / 15.0).clamp(0.1, 0.9) };
    let arc = |x: f32| side * 0.78 - side * 0.52 * (std::f32::consts::PI * (x / side)).sin();
    let radius = side * 0.2;
    let (x0, y0) = (side * (0.2 + 0.6 * share), arc(side * (0.2 + 0.6 * share)));
    let mut dots = Vec::with_capacity((SIDE * SIDE * 4) as usize);
    for row in 0..SIDE {
        for column in 0..SIDE {
            let (x, y) = (column as f32 + 0.5, row as f32 + 0.5);
            let solid = |inside: f32| (inside + 0.5).clamp(0.0, 1.0);
            let mut disc = solid(radius - (x - x0).hypot(y - y0));
            if night {
                disc *= 1.0 - solid(radius * 0.86 - (x - x0 - radius * 0.5).hypot(y - y0 + radius * 0.35));
            }
            let slope = ((arc(x + 0.5) - arc(x - 0.5)).powi(2) + 1.0).sqrt();
            let line = solid(2.2 - (y - arc(x)).abs() / slope) * 0.75;
            let gap = solid((x - x0).hypot(y - y0) - radius - 3.5);
            let (colour, cover) = if disc > 0.0 { (if night { [214, 226, 236] } else { [246, 190, 84] }, disc) } else { ([142, 160, 172], line * gap) };
            dots.extend_from_slice(&[colour[0], colour[1], colour[2], (cover * 255.0) as u8]);
        }
    }
    dots
}

#[cfg(test)]
mod tests {
    use super::*;

    fn middle(hour: f32) -> f32 {
        let (mut sum, mut count) = (0.0, 0.0);
        for (place, dot) in picture(hour).chunks(4).enumerate() {
            if dot[0] == 246 && dot[3] > 200 {
                sum += (place as u32 % SIDE) as f32;
                count += 1.0;
            }
        }
        sum / count
    }

    #[test]
    fn the_sun_moves_from_left_to_right() {
        assert!(middle(7.0) < middle(12.0) && middle(12.0) < middle(18.5));
        assert_eq!(picture(3.0).len(), (SIDE * SIDE * 4) as usize);
        assert!(picture(3.0).chunks(4).all(|dot| dot[0] != 246));
    }
}
