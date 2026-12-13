import {Link} from 'react-router-dom';
import {PhoneIcon} from './Icons.jsx';

const socials = [
  {href: 'https://vk.com', label: 'ВКонтакте', src: '/assets/social/vk.png'},
  {href: 'https://t.me', label: 'Telegram', src: '/assets/social/telegram.png'},
  {
    href: 'https://wa.me/78006783424',
    label: 'WhatsApp',
    src: '/assets/social/whatsapp.png',
  },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link className="footer-logo" to="/">
            <span className="footer-logo-accent">Gadget</span>
            <span>Hub</span>
          </Link>
          <p>Магазин надёжных гаджетов</p>
          <p className="footer-copyright">
            © 2024 ООО «Гаджет Хаб». Все права защищены
          </p>
        </div>

        <div className="footer-contacts">
          <a className="footer-phone" href="tel:88006783424">
            <PhoneIcon size={25} />
            <span>8 (800) 678-34-24</span>
          </a>
        </div>

        <div className="social-links">
          {socials.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              aria-label={social.label}
            >
              <img src={social.src} alt="" width="34" height="34" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
