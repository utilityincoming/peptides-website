/** Numbered links from a fact to its entries in the record's source list. */
export function SourceRefs({ ids, order }: { ids: string[]; order: string[] }) {
  return ids.map((id) => {
    const number = order.indexOf(id) + 1;
    return (
      <a
        key={id}
        href={`#source-${number}`}
        aria-label={`Source ${number}`}
        className="ml-1 inline-block px-0.5 font-mono text-[0.8125rem]"
      >
        [{number}]
      </a>
    );
  });
}
