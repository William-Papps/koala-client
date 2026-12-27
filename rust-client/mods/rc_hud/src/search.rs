//! Inventory search: which items match what was typed. It only highlights; it never moves an item.

/// The longest search text kept.
pub const MAX: usize = 40;

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Search {
    /// Whether typing goes to the search box.
    pub typing: bool,
    query: String,
    words: Vec<String>,
}

impl Search {
    pub fn query(&self) -> &str {
        &self.query
    }

    /// Whether anything is highlighted.
    pub fn filtering(&self) -> bool {
        !self.words.is_empty()
    }

    pub fn push(&mut self, c: char) {
        if !c.is_control() && self.query.chars().count() < MAX {
            self.query.push(c);
            self.split();
        }
    }

    pub fn backspace(&mut self) {
        self.query.pop();
        self.split();
    }

    pub fn close(&mut self) {
        *self = Self::default();
    }

    fn split(&mut self) {
        self.words = self.query.to_lowercase().split_whitespace().map(str::to_owned).collect();
    }

    /// Whether every typed word is in the item's name.
    pub fn matches(&self, name: &str) -> bool {
        let name = name.to_lowercase();
        self.words.iter().all(|word| name.contains(word.as_str()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn typed(text: &str) -> Search {
        let mut search = Search { typing: true, ..Search::default() };
        text.chars().for_each(|c| search.push(c));
        search
    }

    #[test]
    fn every_word_must_be_in_the_name_in_any_order_and_case() {
        assert!(typed("gold app").matches("Golden Apple"));
        assert!(typed("APPLE golden").matches("Golden Apple"));
        assert!(!typed("golden carrot").matches("Golden Apple"));
    }

    #[test]
    fn spaces_alone_highlight_nothing() {
        assert!(!typed("   ").filtering());
        assert!(!typed("").filtering());
        assert!(typed("a").filtering());
    }

    #[test]
    fn backspace_close_and_the_length_limit() {
        let mut search = typed("ab");
        search.backspace();
        assert_eq!(search.query(), "a");
        search.backspace();
        search.backspace();
        assert_eq!(search.query(), "");
        assert_eq!(typed(&"x".repeat(200)).query().len(), MAX);
        assert_eq!(typed("a\n\u{8}b").query(), "ab");
        let mut search = typed("abc");
        search.close();
        assert_eq!(search, Search::default());
    }
}
