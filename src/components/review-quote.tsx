import './components.css';

/** A short student review: the quote stays in its original English in every language (lang="en" for screen readers);
 *  only the caption "Name, Month Year" is translated. */
export function ReviewQuote({ quote, caption }: { quote: string; caption: string }) {
  return (
    <figure className="q">
      <blockquote lang="en">
        <p>{quote}</p>
      </blockquote>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
