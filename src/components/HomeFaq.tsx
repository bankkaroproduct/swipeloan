import { brandConfig } from "@/config/brand.config";

const FAQS = [
  {
    q: `Does ${brandConfig.name} issue these credit cards?`,
    a: `No. ${brandConfig.name} is a platform, not a bank. Each card is issued by the bank or card company named on it, which reviews your application and makes the final decision.`,
  },
  {
    q: "What does lifetime free mean?",
    a: "The card has no joining fee and no annual fee. Other charges, such as interest on unpaid balances, late payment fees and forex markup, can still apply.",
  },
  {
    q: "Do the fees shown include GST?",
    a: "Yes. Joining and annual fees on the card tiles include 18% GST. Open a card's details to see the fee before GST.",
  },
  {
    q: "How are the savings calculated?",
    a: "They are estimates based on the spends you enter and each card's reward rates. Your actual savings depend on how you use the card and on the issuer's current terms.",
  },
];

export default function HomeFaq() {
  return (
    <section className="sl-section sl-faq" aria-labelledby="faq-heading">
      <span className="sl-faq__glow" aria-hidden="true" />
      <div className="sl-wrap">
        <div className="sl-section__head sl-section__head--center"><h2 id="faq-heading">Credit card FAQs</h2></div>
        <div className="sl-faq__list">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary><span className="sl-faq__q">{f.q}</span></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
