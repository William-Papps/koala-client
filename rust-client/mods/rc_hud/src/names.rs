//! Hide my name: swaps your own name for another word in text drawn on your screen only.
use mod_api::Text;
use mod_api::text::TextContent;

/// `text` with whole-word `name` written as `alias`. `Alex` leaves `Alexander` alone.
pub fn replace(text: &str, name: &str, alias: &str) -> String {
    let word = |c: char| c.is_ascii_alphanumeric() || c == '_';
    if name.is_empty() {
        return text.to_owned();
    }
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(at) = rest.find(name) {
        let (before, after) = (&rest[..at], &rest[at + name.len()..]);
        // A legacy colour code (`§a`) before the name is not part of a longer word.
        let coded = before.chars().rev().nth(1) == Some('§');
        let joined =
            before.chars().next_back().is_some_and(word) && !coded || after.chars().next().is_some_and(word);
        out.push_str(before);
        out.push_str(if joined { name } else { alias });
        rest = after;
    }
    out.push_str(rest);
    out
}

/// [`replace`] through a component and everything inside it, keeping its colours.
pub fn replace_in(text: &mut Text, name: &str, alias: &str) {
    match &mut text.content {
        TextContent::Literal(s) => *s = replace(s, name, alias),
        TextContent::Translatable { arguments, .. } => {
            arguments.iter_mut().for_each(|t| replace_in(t, name, alias));
        }
        _ => {}
    }
    text.children.iter_mut().for_each(|t| replace_in(t, name, alias));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_whole_name_changes() {
        assert_eq!(replace("Hi Alex!", "Alex", "You"), "Hi You!");
        assert_eq!(replace("Alexander", "Alex", "You"), "Alexander");
        assert_eq!(replace("xAlex Alex_1", "Alex", "You"), "xAlex Alex_1");
        assert_eq!(replace("[VIP]Alex: Alex", "Alex", "You"), "[VIP]You: You");
        assert_eq!(replace("§aAlex", "Alex", "You"), "§aYou");
        assert_eq!(replace("no name", "", "You"), "no name");
    }

    #[test]
    fn a_name_inside_a_component_changes_and_its_siblings_stay() {
        let mut text = Text::literal("Kills ").append(Text::literal("Alex"));
        replace_in(&mut text, "Alex", "You");
        assert_eq!(text.plain(), "Kills You");
    }
}
