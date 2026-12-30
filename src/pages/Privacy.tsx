import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import { Text } from '../components/ui/Text';
import SEO from '../components/SEO';
import { Trans, useTranslation } from 'react-i18next';
import { PRIVACY_EMAIL } from '../data/navigation';

const linkClass = 'link';
const listClass = 'type-body list-disc space-y-[5px] pl-5';

const components = {
  strong: <strong />,
  google: (
    <a
      href="https://policies.google.com/technologies/partner-sites"
      className={linkClass}
    />
  ),
  optout: (
    <a href="https://tools.google.com/dlpage/gaoptout" className={linkClass} />
  ),
  npc: <a href="https://privacy.gov.ph" className={linkClass} />,
  email: <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass} />,
};

// Keep this page true: when the site starts or stops using an outside service,
// or the Facebook app does something new, change the text in both languages.
export default function Privacy() {
  const { t } = useTranslation();

  const paragraph = (key: string) => (
    <p className="type-body">
      <Trans
        i18nKey={`privacy.${key}`}
        values={{ email: PRIVACY_EMAIL }}
        components={components}
      />
    </p>
  );

  const list = (key: string) => (
    <ul className={listClass}>
      {(t(`privacy.${key}`, { returnObjects: true }) as string[]).map(
        (item, index) => (
          <li key={item}>
            <Trans
              i18nKey={`privacy.${key}.${index}`}
              components={components}
            />
          </li>
        )
      )}
    </ul>
  );

  const heading = (key: string) => (
    <Heading level={2} size="m">
      {t(`privacy.${key}Title`)}
    </Heading>
  );

  return (
    <>
      <SEO
        title={t('common.privacy')}
        description={t('privacy.seoDescription')}
      />
      <Section>
        <Breadcrumbs />
        <div className="max-w-[640px]">
          <Heading>{t('common.privacy')}</Heading>
          <p className="type-body mb-[15px]">{t('privacy.updated')}</p>
          <Text size="lg">{t('privacy.intro')}</Text>
        </div>

        <div className="max-w-[640px] space-y-[30px] tablet:space-y-[45px]">
          <div>
            {heading('collect')}
            {list('collect')}
          </div>
          <div>
            {heading('use')}
            {paragraph('use')}
          </div>
          <div>
            {heading('services')}
            <div className="space-y-[15px]">
              {paragraph('services')}
              {list('serviceList')}
            </div>
          </div>
          <div>
            {heading('facebook')}
            <div className="space-y-[15px]">
              {paragraph('facebook')}
              {paragraph('facebookMessages')}
            </div>
          </div>
          <div>
            {heading('choices')}
            <div className="space-y-[15px]">
              {list('choices')}
              {paragraph('rights')}
            </div>
          </div>
          <div>
            {heading('contact')}
            {paragraph('contact')}
          </div>
          <div>
            {heading('changes')}
            {paragraph('changes')}
          </div>
        </div>
      </Section>
    </>
  );
}
