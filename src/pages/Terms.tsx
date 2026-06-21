import { Link } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";

const sections: { heading: string; body: React.ReactNode }[] = [
  {
    heading: "1. About Us",
    body: (
      <>
        Barber Smart Official is a private, appointment-only barbering service operated from a home-based studio in the United Kingdom.
        All bookings and contact are handled through the app — email bsmarter931@gmail.com.
      </>
    ),
  },
  {
    heading: "2. Bookings & Appointments",
    body: (
      <>
        All appointments must be booked in advance through our online booking system, by phone, or by direct message. Bookings are only
        confirmed once you receive an explicit confirmation from us. A "pending" booking is not a confirmed appointment. We reserve the
        right to refuse or cancel any booking at our discretion.
      </>
    ),
  },
  {
    heading: "3. Operating Hours",
    body: (
      <>
        Standard operating hours are <strong>Monday to Saturday, 09:00 – 17:00</strong>. We are <strong>closed on Sundays</strong>.
        Appointments are scheduled in 30-minute slots. Out-of-hours bookings are not accepted unless arranged privately in writing.
      </>
    ),
  },
  {
    heading: "4. Pricing & Payment",
    body: (
      <>
        Service prices are: <strong>Full Trim £50</strong>, <strong>Shape Up £25</strong>, <strong>Kids Cut £25 (under 13) / £30 (13 and over)</strong>, <strong>Celebrity Package £200</strong>. Prices are
        inclusive of all applicable taxes and may be updated from time to time. Payment is due in full at the end of each appointment,
        unless paid in advance via an active subscription. We accept cash and contactless/card payments. Failed payments must be settled
        within 24 hours.
      </>
    ),
  },
  {
    heading: "5. Late Arrivals (15-Minute Policy)",
    body: (
      <>
        Punctuality is essential as appointments are tightly scheduled. The following late-arrival rules apply to every Client without
        exception:
        <ul className="mt-3 space-y-2 list-disc pl-5">
          <li>A grace period of <strong>15 minutes</strong> is permitted from your scheduled appointment time.</li>
          <li>If you arrive <strong>more than 15 minutes late</strong>, we reserve the right to <strong>cancel or shorten</strong> your appointment to avoid disruption to other Clients.</li>
          <li>A cancellation due to lateness is treated as a <strong>late cancellation</strong> and may incur a fee equal to <strong>50% of the service price</strong>.</li>
          <li>If your appointment is shortened, the <strong>full service price</strong> remains payable.</li>
          <li>Repeated lateness (3+ occurrences in any rolling 6-month period) may result in a requirement to pre-pay future bookings, or refusal of future bookings at our sole discretion.</li>
          <li>If you anticipate being late, you must notify us via the in-app messaging or contact form as soon as possible. Notification does not guarantee that your appointment will be honoured.</li>
        </ul>
      </>
    ),
  },
  {
    heading: "6. Cancellations & Rescheduling (24-Hour Policy)",
    body: (
      <>
        We require a minimum of <strong>24 hours' notice</strong> to cancel or reschedule any appointment.
        <ul className="mt-3 space-y-2 list-disc pl-5">
          <li>Cancellations made <strong>more than 24 hours</strong> before the appointment: free of charge.</li>
          <li>Cancellations made <strong>less than 24 hours</strong> before the appointment: a fee of <strong>50% of the booked service price</strong> applies.</li>
          <li><strong>No-shows</strong> (failure to attend without notice): the <strong>full service price</strong> is payable before any future booking is accepted.</li>
          <li>Rescheduling within the 24-hour window is treated as a late cancellation.</li>
        </ul>
      </>
    ),
  },
  {
    heading: "7. Subscriptions",
    body: (
      <>
        We offer monthly subscription plans: <strong>Basic (£35 / 1 trim)</strong>, <strong>Standard (£60 / 2 trims)</strong> and{" "}
        <strong>Premium (£100 / 4 trims)</strong>. Subscriptions renew monthly and unused trims do <strong>not</strong> roll over.
        Subscriptions may be cancelled at any time, effective from the end of the current billing period. Subscription trims remain
        subject to all other Terms, including the lateness and cancellation policies.
      </>
    ),
  },
  {
    heading: "8. Loyalty Programme",
    body: (
      <>
        Loyalty points are awarded at our discretion and have no cash value. Points cannot be transferred, sold or refunded. We reserve
        the right to amend or withdraw the loyalty programme at any time.
      </>
    ),
  },
  {
    heading: "9. Health, Safety & Hygiene",
    body: (
      <>
        Please <strong>do not attend</strong> your appointment if you are unwell with a contagious condition (including but not limited
        to flu, COVID-19, scalp infections, head lice, or open skin wounds in the area to be serviced). We reserve the right to refuse
        service if we reasonably believe a Client poses a health risk. In such cases, the lateness/cancellation fees in clauses 5 and 6
        may still apply. Please disclose any allergies, skin sensitivities or medical conditions before your service begins.
      </>
    ),
  },
  {
    heading: "10. Children & Minors",
    body: (
      <>
        Clients under the age of 16 must be accompanied by a parent or guardian for the duration of the appointment. The accompanying
        adult is responsible for the minor's behaviour and safety on the premises.
      </>
    ),
  },
  {
    heading: "11. Conduct on the Premises",
    body: (
      <>
        As this is a home-based studio, we ask all Clients to behave respectfully towards the property, its occupants and any pets. We
        reserve the right to refuse service and to terminate any appointment immediately, without refund, in the event of abusive,
        threatening, intoxicated or otherwise inappropriate behaviour.
      </>
    ),
  },
  {
    heading: "12. Personal Belongings",
    body: (
      <>
        Clients are responsible for their own personal belongings at all times. We accept no liability for loss of, or damage to,
        personal items brought onto the premises.
      </>
    ),
  },
  {
    heading: "13. Service Results",
    body: (
      <>
        We use our professional judgement to deliver the agreed service. While we will always do our best to achieve the requested
        style, results may vary based on hair type, condition and length. If you are not satisfied with your service, please raise any
        concerns <strong>before leaving the premises</strong> so we can address them. Refunds are not offered for completed services,
        but a complimentary adjustment may be provided at our discretion within 7 days.
      </>
    ),
  },
  {
    heading: "14. Photography",
    body: (
      <>
        We may, with your verbal consent, photograph completed haircuts for use in our portfolio, website and social media. You may
        withdraw consent at any time by contacting us in writing.
      </>
    ),
  },
  {
    heading: "15. Data Protection (UK GDPR)",
    body: (
      <>
        We collect and process personal data (name, phone number, email, booking history) solely to manage your appointments and to
        comply with our legal obligations. Your data is stored securely and is not shared with third parties for marketing purposes.
        You have the right to request access to, correction of, or deletion of your personal data by emailing{" "}
        <a href="mailto:bsmarter931@gmail.com" className="text-primary underline">bsmarter931@gmail.com</a>.
      </>
    ),
  },
  {
    heading: "16. Liability",
    body: (
      <>
        Nothing in these Terms limits our liability for death or personal injury caused by our negligence, or for fraud. Subject to
        that, our total liability to any Client in relation to any single appointment shall not exceed the price paid for that
        appointment.
      </>
    ),
  },
  {
    heading: "17. Changes to These Terms",
    body: (
      <>
        We may update these Terms from time to time. The version in force is the version published on our website on the date of your
        booking.
      </>
    ),
  },
  {
    heading: "18. Governing Law",
    body: (
      <>
        These Terms are governed by the laws of <strong>England and Wales</strong>. Any dispute shall be subject to the exclusive
        jurisdiction of the courts of England and Wales.
      </>
    ),
  },
  {
    heading: "19. Contact",
    body: (
      <>
        Questions about these Terms? Contact us at{" "}
        <a href="mailto:bsmarter931@gmail.com" className="text-primary underline">bsmarter931@gmail.com</a> or via the in-app contact form.
      </>
    ),
  },
];

const Terms = () => {
  const updated = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50">
        <div className="container mx-auto px-6 py-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Barber Smart Official" className="h-10 w-auto" />
            <span className="font-display text-base font-semibold text-foreground hidden sm:inline">Barber Smart Official</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <div className="mb-10">
          <p className="font-body text-xs uppercase tracking-[0.2em] text-primary mb-3">Legal</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-3">Terms &amp; Conditions</h1>
          <p className="font-body text-sm text-muted-foreground">
            Last updated: {updated} · Jurisdiction: England &amp; Wales
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <a href="/BarberSmart-Terms-and-Conditions.pdf" download>
                <Download className="w-4 h-4" /> Download PDF
              </a>
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 md:p-8 mb-8">
          <p className="font-body text-sm md:text-base text-muted-foreground leading-relaxed">
            These Terms &amp; Conditions (the "Terms") govern all bookings and services provided by Barber Smart Official ("we", "us",
            "our"), a home-based barbering service operating in the United Kingdom. By booking an appointment with us — via our website,
            phone, or in person — you ("the Client") confirm that you have read, understood and agree to be bound by these Terms.
          </p>
        </div>

        <div className="space-y-8">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-3">{s.heading}</h2>
              <div className="font-body text-sm md:text-base text-muted-foreground leading-relaxed">{s.body}</div>
            </section>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <p className="font-body text-xs text-muted-foreground/70 italic">
            By booking an appointment with Barber Smart Official, you confirm acceptance of these Terms &amp; Conditions in full.
          </p>
        </div>
      </main>
    </div>
  );
};

export default Terms;
