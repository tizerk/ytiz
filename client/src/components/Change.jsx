function Change({ header, features }) {
  const match = header.match(/^Release\s+([\d.]+)\s*-\s*(.+)$/);
  const version = match ? `v${match[1]}` : null;
  const date = match ? match[2] : header;

  return (
    <article className="mb-8 last:mb-1">
      <h3 className="mb-2.5 flex flex-wrap items-baseline gap-2.5">
        {version ? (
          <>
            <span className="text-base font-bold tracking-tight text-text sm:text-xl">
              {version}
            </span>
            <span className="text-xs font-medium text-slate-400 sm:text-sm">
              {date}
            </span>
          </>
        ) : (
          <span className="text-base font-bold text-text sm:text-xl">
            {header}
          </span>
        )}
      </h3>
      <ul className="ml-5 list-disc space-y-1.5 text-sm leading-relaxed text-slate-200 sm:text-base">
        {features.map((feature, index) => (
          <li key={index}>{feature}</li>
        ))}
      </ul>
    </article>
  );
}

export default Change;
