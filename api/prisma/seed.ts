import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const genreNames = [
  'African Literature',
  'Science Fiction',
  'Technology',
  'History',
  'Fantasy',
  'Classics',
];

interface SeedBook {
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
  totalCopies: number;
  genre: string;
  // Text readers can open once their borrow request is approved.
  // Only public-domain text belongs here.
  content?: string;
}

// Sample data. The ISBNs are made-up placeholders, not real ones.
const books: SeedBook[] = [
  // African Literature
  { title: 'Things Fall Apart', author: 'Chinua Achebe', isbn: 'SAMPLE-0001', publishedYear: 1958, totalCopies: 3, genre: 'African Literature' },
  { title: 'Weep Not, Child', author: 'Ngugi wa Thiongo', isbn: 'SAMPLE-0002', publishedYear: 1964, totalCopies: 2, genre: 'African Literature' },
  { title: 'Petals of Blood', author: 'Ngugi wa Thiongo', isbn: 'SAMPLE-0003', publishedYear: 1977, totalCopies: 2, genre: 'African Literature' },
  { title: 'Half of a Yellow Sun', author: 'Chimamanda Ngozi Adichie', isbn: 'SAMPLE-0004', publishedYear: 2006, totalCopies: 2, genre: 'African Literature' },

  // Science Fiction
  { title: 'Dune', author: 'Frank Herbert', isbn: 'SAMPLE-0005', publishedYear: 1965, totalCopies: 3, genre: 'Science Fiction' },
  { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', isbn: 'SAMPLE-0006', publishedYear: 1969, totalCopies: 1, genre: 'Science Fiction' },
  { title: 'Neuromancer', author: 'William Gibson', isbn: 'SAMPLE-0007', publishedYear: 1984, totalCopies: 2, genre: 'Science Fiction' },
  { title: 'Binti', author: 'Nnedi Okorafor', isbn: 'SAMPLE-0008', publishedYear: 2015, totalCopies: 2, genre: 'Science Fiction' },

  // Technology
  { title: 'Clean Code', author: 'Robert C. Martin', isbn: 'SAMPLE-0009', publishedYear: 2008, totalCopies: 2, genre: 'Technology' },
  { title: 'The Pragmatic Programmer', author: 'Andrew Hunt and David Thomas', isbn: 'SAMPLE-0010', publishedYear: 1999, totalCopies: 2, genre: 'Technology' },
  { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', isbn: 'SAMPLE-0011', publishedYear: 2017, totalCopies: 1, genre: 'Technology' },
  { title: "You Don't Know JS Yet", author: 'Kyle Simpson', isbn: 'SAMPLE-0012', publishedYear: 2020, totalCopies: 2, genre: 'Technology' },

  // History
  { title: 'Sapiens', author: 'Yuval Noah Harari', isbn: 'SAMPLE-0013', publishedYear: 2011, totalCopies: 3, genre: 'History' },
  { title: 'Guns, Germs, and Steel', author: 'Jared Diamond', isbn: 'SAMPLE-0014', publishedYear: 1997, totalCopies: 2, genre: 'History' },
  { title: 'Africa: A Biography of the Continent', author: 'John Reader', isbn: 'SAMPLE-0015', publishedYear: 1998, totalCopies: 1, genre: 'History' },

  // Fantasy
  { title: 'The Hobbit', author: 'J. R. R. Tolkien', isbn: 'SAMPLE-0016', publishedYear: 1937, totalCopies: 3, genre: 'Fantasy' },
  { title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', isbn: 'SAMPLE-0017', publishedYear: 1968, totalCopies: 2, genre: 'Fantasy' },
  { title: 'The Name of the Wind', author: 'Patrick Rothfuss', isbn: 'SAMPLE-0018', publishedYear: 2007, totalCopies: 2, genre: 'Fantasy' },

  // Public-domain books with readable text (opening passages)
  {
    title: "Alice's Adventures in Wonderland",
    author: 'Lewis Carroll',
    isbn: 'SAMPLE-0019',
    publishedYear: 1865,
    totalCopies: 2,
    genre: 'Fantasy',
    content: `Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?"

So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.`,
  },
  {
    title: 'The Time Machine',
    author: 'H. G. Wells',
    isbn: 'SAMPLE-0020',
    publishedYear: 1895,
    totalCopies: 2,
    genre: 'Science Fiction',
    content: `The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us. His grey eyes shone and twinkled, and his usually pale face was flushed and animated. The fire burned brightly, and the soft radiance of the incandescent lights in the lilies of silver caught the bubbles that flashed and passed in our glasses.`,
  },
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    isbn: 'SAMPLE-0021',
    publishedYear: 1813,
    totalCopies: 2,
    genre: 'Classics',
    content: `It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.

However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters.`,
  },
];

async function main() {
  // Create the genres (upsert means running the seed twice is safe)
  const genreIds: Record<string, number> = {};

  for (const name of genreNames) {
    const genre = await prisma.genre.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    genreIds[name] = genre.id;
  }

  // Create the books, each linked to its genre through genreId
  for (const book of books) {
    const { genre, content, ...data } = book;

    await prisma.book.upsert({
      where: { isbn: data.isbn },
      update: {},
      create: {
        ...data,
        genreId: genreIds[genre],
        ...(content ? { bookContent: { create: { text: content } } } : {}),
      },
    });
  }

  // Spaces patrons can book (names match the booking form)
  const spaces = [
    { name: 'Quiet study room', capacity: 4 },
    { name: 'Group study room', capacity: 8 },
    { name: 'Computer lab', capacity: 20 },
    { name: 'Meeting room', capacity: 10 },
  ];

  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: {},
      create: space,
    });
  }

  // Sample librarian account for testing the protected routes.
  // On the live site the password comes from the LIBRARIAN_PASSWORD
  // environment variable. The fallback is for local development only.
  const librarianPassword = process.env.LIBRARIAN_PASSWORD ?? 'Librarian123!';
  const passwordHash = await bcrypt.hash(librarianPassword, 10);

  await prisma.user.upsert({
    where: { email: 'librarian@library.test' },
    update: { password: passwordHash, role: 'LIBRARIAN' },
    create: {
      email: 'librarian@library.test',
      name: 'Sample Librarian',
      password: passwordHash,
      role: 'LIBRARIAN',
    },
  });

  console.log(
    `Seeded ${genreNames.length} genres, ${books.length} books and 1 librarian.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
