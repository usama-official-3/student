import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { BookMarked, BookOpen, Library } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const BOOKS = [
  { title: 'Lecture notes', tone: 'teal', Icon: BookOpen },
  { title: 'Weak topics', tone: 'sky', Icon: BookMarked },
  { title: 'Exam pack', tone: 'mint', Icon: Library },
  { title: 'PDF toolkit', tone: 'teal', Icon: BookOpen },
  { title: 'Study board', tone: 'sky', Icon: BookMarked },
  { title: 'Weekly plan', tone: 'mint', Icon: Library },
] as const;

/**
 * Books / study artifacts rise into view on scroll — continuous rhythm piece.
 */
export function ScrollBookParade() {
  const rootRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduce) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        root.querySelectorAll('.mkt-book'),
        { y: 80, opacity: 0, rotate: -6 },
        {
          y: 0,
          opacity: 1,
          rotate: 0,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: {
            trigger: root,
            start: 'top 80%',
            end: 'center 35%',
            scrub: 0.7,
          },
        },
      );
    }, root);

    return () => ctx.revert();
  }, [reduce]);

  return (
    <section ref={rootRef} className="mkt-books" aria-labelledby="mkt-books-title">
      <div className="mkt-scroll-intro">
        <p className="mkt-eyebrow">Study surface</p>
        <h2 id="mkt-books-title">Books and tools appear as you scroll</h2>
        <p>
          Notes, topics, boards, PDFs, and plans — the same toolkit waiting after you register —
          drifting into place with the page rhythm.
        </p>
      </div>
      <div className="mkt-book-row">
        {BOOKS.map((book, index) => {
          const Icon = book.Icon;
          return (
            <article
              key={book.title}
              className={`mkt-book mkt-book-${book.tone}`}
              style={{ ['--book-i' as string]: index }}
            >
              <Icon size={22} aria-hidden />
              <h3>{book.title}</h3>
            </article>
          );
        })}
      </div>
    </section>
  );
}
