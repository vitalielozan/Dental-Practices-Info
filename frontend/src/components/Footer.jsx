import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Mail,
  Cog,
  Phone,
  MapPin,
  Building2,
  Send,
} from 'lucide-react';

function Footer() {
  const { t } = useTranslation(['header', 'footer']);
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className='w-full border-t border-border/40 bg-background'>
      <div className='container mx-auto max-w-screen-2xl px-4 py-8'>
        <div className='grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4'>
          {/* Company Info Section */}
          <section className='space-y-4'>
            <Link
              to='/'
              onClick={scrollToTop}
              className='flex items-center gap-2 font-semibold text-lg hover:opacity-80 transition-opacity'
            >
              <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white'>
                <Building2 className='h-5 w-5' />
              </div>
              <span className='hidden sm:inline-block'>
                {t('header:appTitle')}
              </span>
            </Link>
            <p className='text-sm text-muted-foreground leading-relaxed'>
              {t('footer:companyInfo')}
            </p>
            <div className='flex ms-5 gap-4'>
              <a
                href='mailto:contact@example.com'
                className='flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-accent hover:text-accent-foreground'
                aria-label='Email'
              >
                <Send className='h-5 w-5' />
              </a>
              <a
                href='https://github.com/vitalielozan'
                target='_blank'
                rel='noopener noreferrer'
                className='flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-accent hover:text-accent-foreground'
                aria-label='Github'
              >
                <span aria-hidden='true' className='text-xs font-bold'>GH</span>
              </a>
              <a
                href='https://www.linkedin.com/in/vitalie-lozan-122745350?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_contact_details%3Bbvl4LE%2FQR8%2B4nepa6aZiIw%3D%3D'
                target='_blank'
                rel='noopener noreferrer'
                className='flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-accent hover:text-accent-foreground'
                aria-label='LinkedIn'
              >
                <span aria-hidden='true' className='text-sm font-bold'>in</span>
              </a>
            </div>
          </section>

          {/* Quick Links Section */}
          <section className='space-y-3'>
            <h3 className='text-base font-semibold'>
              {t('footer:quickLinks')}
            </h3>
            <ul className='space-y-2'>
              <li>
                <Link
                  to='/'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('header:home')}
                </Link>
              </li>
              <li>
                <Link
                  to='/praxen'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('header:praxen')}
                </Link>
              </li>
              <li>
                <Link
                  to='/about'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('header:about')}
                </Link>
              </li>
            </ul>
          </section>

          {/* Contact Info Section */}
          <section className='space-y-3'>
            <h3 className='text-base font-semibold'>{t('footer:contact')}</h3>
            <ul className='space-y-3'>
              <li className='flex items-start gap-3'>
                <MapPin className='h-5 w-5 text-muted-foreground mt-0.5 shrink-0' />
                <span className='text-sm text-muted-foreground'>
                  {t('footer:address')}
                  <br />
                  {t('city')}
                </span>
              </li>
              <li className='flex items-center gap-3'>
                <Phone className='h-5 w-5 text-muted-foreground shrink-0' />
                <a
                  href='tel:+49123456789'
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('footer:phone')}
                </a>
              </li>
              <li className='flex items-center gap-3'>
                <Mail className='h-5 w-5 text-muted-foreground shrink-0' />
                <a
                  href='mailto:contact@example.com'
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('footer:email')}
                </a>
              </li>
            </ul>
          </section>

          {/* Additional Info Section */}
          <section className='space-y-3'>
            <h3 className='text-base font-semibold'>
              {t('footer:information')}
            </h3>
            <ul className='space-y-3'>
              <li>
                <Link
                  to='/privacy'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('footer:privacy')}
                </Link>
              </li>
              <li>
                <Link
                  to='/terms'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('footer:terms')}
                </Link>
              </li>
              <li>
                <Link
                  to='/faq'
                  onClick={scrollToTop}
                  className='text-sm text-muted-foreground hover:text-foreground transition-colors'
                >
                  {t('footer:faq')}
                </Link>
              </li>
            </ul>
          </section>
        </div>

        {/* Bottom Bar */}
        <div className='mt-8 border-t border-border/40 pt-4'>
          <div className='flex flex-col items-center justify-between gap-4 md:flex-row'>
            <aside className='flex flex-wrap items-center justify-center gap-4'>
              <Cog size={32} className='fill-current' />
              <p>
                Copyright © {new Date().getFullYear()} - {t('footer:copyright')}
              </p>
            </aside>

            <div className='flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground'>
              <Link
                to='/sitemap'
                onClick={scrollToTop}
                className='hover:text-foreground transition-colors'
              >
                {t('footer:sitemap')}
              </Link>
              <Link
                to='/accessibility'
                onClick={scrollToTop}
                className='hover:text-foreground transition-colors'
              >
                {t('footer:accessibility')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
