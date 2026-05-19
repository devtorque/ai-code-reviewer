export const EXAMPLE_LANGUAGE = 'javascript'

export const EXAMPLE_SNIPPET = `function getUserData(userId) {
  // Vulnerability: SQL injection — user input concatenated directly into query
  const query = "SELECT * FROM users WHERE id = " + userId;
  const result = db.execute(query);

  const items = result.rows;

  // Bug: off-by-one — loop runs one past the end of the array
  for (let i = 0; i <= items.length; i++) {
    console.log(items[i].name);
  }

  // Performance: O(n²) nested loop to find duplicates — use a Set instead
  const seen = [];
  const duplicates = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < seen.length; j++) {
      if (seen[j].id === items[i].id) {
        duplicates.push(items[i]);
      }
    }
    seen.push(items[i]);
  }

  return duplicates;
}`
