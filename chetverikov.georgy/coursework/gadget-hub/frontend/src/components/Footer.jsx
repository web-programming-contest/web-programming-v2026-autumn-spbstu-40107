import React from 'react';
import {Link} from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <span className="footer-logo-icon">G</span>
            <span>Gadget Hub</span>
          </Link>
          <p className="p14" style={{opacity: 0.85}}>
            Магазин надежных гаджетов
          </p>
          <p className="p12" style={{opacity: 0.65, marginTop: 12}}>
            © 2024 ООО &quot;Гаджет Хаб&quot;. Все права защищены.
          </p>
        </div>

        <div className="footer-contacts">
          <a href="tel:88006783424" className="footer-phone">
            8 (800) 678-34-24
          </a>
          <div className="socials-row">
            <a
              href="#vk"
              className="social-pill"
              onClick={(e) => e.preventDefault()}
            >
              VK
            </a>
            <a
              href="#tg"
              className="social-pill"
              onClick={(e) => e.preventDefault()}
            >
              TG
            </a>
            <a
              href="#yt"
              className="social-pill"
              onClick={(e) => e.preventDefault()}
            >
              YT
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
