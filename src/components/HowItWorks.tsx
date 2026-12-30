const STEPS = [
  { title: "Explore", text: "Browse cards by category, or tell us what you spend each month." },
  { title: "Compare", text: "Check fees, rewards and what each card could save you in a year." },
  { title: "Apply", text: "Finish on the issuer's own site. The issuer makes the decision." },
];

export default function HowItWorks() {
  return (
    <section className="sl-section" aria-labelledby="how-heading">
      <div className="sl-wrap">
        <div className="sl-section__head sl-section__head--center">
          <h2 id="how-heading">Three steps, start to finish</h2>
        </div>
        <ol className="sl-steps sl-steps--3">
          {STEPS.map((s) => (
            <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
