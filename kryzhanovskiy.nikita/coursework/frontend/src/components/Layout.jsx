import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';

function ScrollToTop() {
  const {pathname} = useLocation();
  useEffect(() => {
    window.scrollTo({top: 0, left: 0, behavior: 'instant'});
  }, [pathname]);
  return null;
}

export default function Layout({children}) {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <Header />
      <main className="site-main">{children}</main>
      <Footer />
    </div>
  );
}
