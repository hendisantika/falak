/** Versi web app (SemVer dari package.json) + hash commit build, untuk footer. */
const VERSION = process.env.APP_VERSION ?? "0.0.0";
const COMMIT = process.env.APP_COMMIT ?? "";

export function AppVersion({className = ""}: {className?: string}) {
  return (
    <span className={"font-mono tabular-nums " + className} title="Versi aplikasi (SemVer) · commit">
      v{VERSION}
      {COMMIT && (
        <>
          {" · "}
          <a className="underline decoration-dotted" href={`https://github.com/hendisantika/falak/commit/${COMMIT}`}>
            {COMMIT}
          </a>
        </>
      )}
    </span>
  );
}
