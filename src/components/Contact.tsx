import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Contact() {
  return <main className="contact-page"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>Contact</div><span className="eyebrow">HERE TO HELP</span><h1>We’re happy to help.</h1><p>For account, delivery, and product questions, start with the relevant AVORA page below. The connected store API does not provide a contact-message or support-email endpoint.</p><div className="contact-links"><Link to="/orders"><span><small>01 · DELIVERY</small><b>Track an order</b></span><ArrowRight /></Link><Link to="/account"><span><small>02 · ACCOUNT</small><b>Manage your details</b></span><ArrowRight /></Link><Link to="/products"><span><small>03 · PRODUCTS</small><b>Explore the catalog</b></span><ArrowRight /></Link></div></main>;
}
