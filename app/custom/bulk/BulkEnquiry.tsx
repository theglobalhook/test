"use client";
import { ArrowRight, MessageCircle, Clock3, CalendarDays } from "lucide-react";
import s from "./bulk.module.css";

const phone = "919625626850";
const message = "Hello The Global Hook! I’m interested in placing a bulk flower order. Please share the details.\n\nQuantity: \nOccasion: \nPreferred flowers / colours: \nDelivery city: \nRequired delivery date: \nAdditional details: ";
const whatsapp = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

export function BulkEnquiry() {
  return (
    <section className={s.panel} aria-labelledby="enquiry-heading">
      <p className={s.eyebrow}>Let’s make something memorable</p>
      <h2 id="enquiry-heading">Tell us about your order.</h2>
      <p className={s.panelLead}>Start a WhatsApp conversation with our team. You can share your quantity, occasion, colour palette, delivery location, and any inspiration you have.</p>
      <a className={s.send} href={whatsapp} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={18} aria-hidden /> Message us on WhatsApp <ArrowRight size={17} aria-hidden />
      </a>
      <div className={s.replyPromise}>
        <div><Clock3 size={19} aria-hidden /><p><strong>Reply within 12 hours</strong><span>Our team will get back to you to discuss your requirements.</span></p></div>
        <div><CalendarDays size={19} aria-hidden /><p><strong>Order confirmation within one day</strong><span>We’ll agree on the pricing and delivery date before confirming your order.</span></p></div>
      </div>
      <p className={s.smallPrint}>Delivery is arranged around your order quantity, design, and required date. For a quicker conversation, you can also message us directly at <a href="https://wa.me/919625626850" target="_blank" rel="noopener noreferrer">+91 96256 26850</a>.</p>
    </section>
  );
}
