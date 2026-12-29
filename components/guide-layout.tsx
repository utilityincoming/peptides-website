import type { ReactNode } from "react";

type Section = { id: string; title: string; content: ReactNode };

export function GuideLayout({ title, intro, sections }: {
  title: string;
  intro: string;
  sections: Section[];
}) {
  return (
    <article className="guide">
      <header>
        <h1 className="page-title">{title}</h1>
        <p className="mt-4 max-w-[64ch] text-lg text-muted">{intro}</p>
      </header>
      <div className="guide-body">
        <nav aria-label={`${title} sections`} className="guide-nav">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">On this page</p>
          {sections.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
        </nav>
        <div className="min-w-0">
          {sections.map(({ id, title, content }) => (
            <section key={id} className="prose" aria-labelledby={id}>
              <h2 id={id} tabIndex={-1}>{title}</h2>
              {content}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
