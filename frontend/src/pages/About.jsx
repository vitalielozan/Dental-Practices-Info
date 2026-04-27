import React from 'react';
import { useTranslation } from 'react-i18next';
import { Github, Linkedin, Mail, Code, Users, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';

function About() {
  const { t } = useTranslation('about');

  const features = [
    {
      icon: <Users className='w-8 h-8' />,
      title: t('features.connectionTitle'),
      description: t('features.connectionDesc'),
    },
    {
      icon: <Code className='w-8 h-8' />,
      title: t('features.techTitle'),
      description: t('features.techDesc'),
    },
    {
      icon: <Lightbulb className='w-8 h-8' />,
      title: t('features.innovationTitle'),
      description: t('features.innovationDesc'),
    },
  ];

  return (
    <div className='min-h-screen bg-base-200'>
      {/* Hero Section */}
      <section className='py-20 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-4xl mx-auto'>
          <div className='text-center mb-12'>
            <h1 className='text-4xl sm:text-5xl font-bold mb-4'>
              {t('pageTitle')}
            </h1>
            <p className='text-xl opacity-70'>{t('heroText')}</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className='py-16 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-4xl mx-auto'>
          <h2 className='text-3xl font-bold mb-12 text-center'>
            {t('whyChooseUs')}
          </h2>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
            {features.map((feature, index) => (
              <div
                key={index}
                className='card shadow-md bg-base-100 hover:shadow-lg transition-shadow'
              >
                <div className='card-body p-8'>
                  <div className='text-primary mb-4'>{feature.icon}</div>
                  <h3 className='card-title text-xl mb-3'>{feature.title}</h3>
                  <p className='opacity-70 leading-relaxed'>
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className='py-16 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-4xl mx-auto'>
          <div className='text-center'>
            <h2 className='text-3xl font-bold mb-6'>{t('mission')}</h2>
            <p className='text-lg opacity-70 leading-relaxed mb-6'>
              {t('missionText')}
            </p>
            <p className='text-lg opacity-70 leading-relaxed'>{t('vision')}</p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className='py-16 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-4xl mx-auto text-center'>
          <h2 className='text-3xl font-bold mb-6'>{t('readyTitle')}</h2>
          <p className='text-lg opacity-70 mb-8'>{t('readyDesc')}</p>
          <div className='flex flex-col sm:flex-row gap-4 justify-center'>
            <Link to='/praxen' className='btn btn-primary btn-lg'>
              {t('discoverClinics')}
            </Link>
            <Link to='/signup' className='btn btn-outline btn-lg'>
              {t('registerNow')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;
