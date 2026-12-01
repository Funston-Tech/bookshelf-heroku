INSERT INTO books (id, title, author, status, rating, added_at) VALUES
  (1, 'The Left Hand of Darkness', 'Ursula K. Le Guin', 'finished', 5, '2026-05-23T09:00:00Z'),
  (2, 'Piranesi', 'Susanna Clarke', 'reading', NULL, '2026-07-01T09:00:00Z'),
  (3, 'The Order of Time', 'Carlo Rovelli', 'want-to-read', NULL, '2026-07-13T09:00:00Z'),
  (4, 'Station Eleven', 'Emily St. John Mandel', 'want-to-read', NULL, '2026-07-19T09:00:00Z');

INSERT INTO notes (id, book_id, body, page, created_at) VALUES
  (1, 1, 'The winter setting does so much work here.', 48, '2026-05-25T09:00:00Z'),
  (2, 1, 'Ended up rereading the last three chapters.', NULL, '2026-05-28T09:00:00Z'),
  (3, 2, 'Keeping a list of the statues as they come up.', 32, '2026-07-03T09:00:00Z');

SELECT setval(pg_get_serial_sequence('books', 'id'), (SELECT MAX(id) FROM books), true);
SELECT setval(pg_get_serial_sequence('notes', 'id'), (SELECT MAX(id) FROM notes), true);
