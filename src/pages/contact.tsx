import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { RevealTitle } from '../components/reveal-title';
import { EmailReveal } from '../components/email-reveal';
import { GITHUB, PREPLY_URL, TELEGRAM } from '../components/links';
import './pages.css';

/** Contact (FR-11, AC-16): Telegram, GitHub, Preply, the email revealed on click (DEC-21) and the privacy statement.
 *  No phone number and no address, on purpose. */
export function ContactPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  return (
    <section className="page" data-page="contact" ref={root}>
      <div className="inner contact">
        <RevealTitle text={t('common.nav.contact')} />
        <ul className="clinks fx">
          <li>
            <ExternalLink className="tg" href={TELEGRAM.url}>
              Telegram {TELEGRAM.handle}
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href={GITHUB.url}>GitHub {GITHUB.handle}</ExternalLink>
          </li>
          <li>
            <ExternalLink href={PREPLY_URL}>{t('contact.preply')}</ExternalLink>
          </li>
        </ul>
        <div className="fx">
          <EmailReveal show={t('contact.show')} copy={t('contact.copy')} copied={t('contact.copied')} />
          <p className="mailnote">{t('contact.mailNote')}</p>
        </div>
        <section className="priv fx" id="privacy" aria-labelledby="privacy-title">
          <h2 className="sub2" id="privacy-title">
            {t('contact.privacyTitle')}
          </h2>
          <p>{t('contact.privacy1')}</p>
          <p>{t('contact.privacy2')}</p>
          <p>{t('contact.privacy3')}</p>
          <p>{t('contact.privacy4')}</p>
        </section>
      </div>
    </section>
  );
}
