import type { ReactNode } from "react";

interface PageHeroProps {
  pill: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Illustration path; when set the hero splits into copy and art, otherwise it is centred. */
  art?: string;
  children?: ReactNode;
}

/** The gradient page header used across swipeloan.in. Clears the fixed navigation itself. */
export default function PageHero({ pill, title, lede, art, children }: PageHeroProps) {
  const copy = (
    <>
      <p className="sl-hero__pill"><span />{pill}</p>
      <h1>{title}</h1>
      {lede && <p className="sl-lede">{lede}</p>}
      {children}
    </>
  );

  return (
    <section className={`sl-hero sl-hero--page sl-under-nav ${art ? "sl-hero--split" : ""}`}>
      <div className="sl-hero__deco" aria-hidden="true"><span /><span /></div>
      <div className="sl-wrap sl-hero__center">
        {art ? <div className="sl-hero__copy">{copy}</div> : copy}
        {art && (
          <figure className="sl-hero__art">
            {/* Animated SVG from swipeloan.in: next/image would not add anything here */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art} width={640} height={560} alt="" />
          </figure>
        )}
      </div>
    </section>
  );
}
