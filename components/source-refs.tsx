/** Numbered links from a fact to its entries in the record's source list. */
export function SourceRefs({ ids, order, field, label }: {
  ids: string[]; order: string[]; field: string; label: string;
}) {
  return [...new Set(ids)].map((id) => {
    const number = order.indexOf(id) + 1;
    if (number === 0) return null;
    return (
      <a
        key={id}
        id={`cite-${field}-${number}`}
        href={`#source-${number}`}
        aria-label={`Source ${number} for ${label}`}
        className="citation font-mono"
      >
        [{number}]
      </a>
    );
  });
}
