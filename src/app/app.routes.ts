/* src/app/app.routes.ts */

/**
 * @file Routing-Konfiguration des Portfolios.
 * @description Definiert Startseite, Projekt-Detailseiten und Fallback-Route mit lazy geladenen Seitenkomponenten.
 */

import { Routes } from '@angular/router';
import { HomeEntryPageComponent } from './pages/home-entry-page/home-entry-page.component';

/** Routen der Portfolio-Anwendung. */
export const routes: Routes = [
  {
    path: '',
    component: HomeEntryPageComponent,
    title: 'Benjamin Bennewitz | Portfolio',
  },
  {
    path: 'portfolio',
    loadComponent: () => import('./pages/portfolio-page/portfolio-page.component').then((component) => component.PortfolioPageComponent),
    title: 'Case Studies | Design. Code. Repeat.',
  },
  {
    path: 'archive',
    loadComponent: () => import('./pages/archive-page/archive-page.component').then((component) => component.ArchivePageComponent),
    title: 'Design Archive | Design. Code. Repeat.',
  },
  {
    path: 'projects/dein-fussabdruck',
    redirectTo: 'projects/bentendo',
    pathMatch: 'full',
  },
  {
    path: 'projects/:slug',
    loadComponent: () => import('./pages/project-detail-page/project-detail-page.component').then((component) => component.ProjectDetailPageComponent),
    title: 'Projekt | Benjamin Bennewitz Portfolio',
  },
  {
    path: 'achievements',
    loadComponent: () => import('./pages/achievements-page/achievements-page.component').then((component) => component.AchievementsPageComponent),
    title: 'Achievements | Benjamin Bennewitz Portfolio',
  },
  {
    path: 'kurzprofil',
    loadComponent: () => import('./pages/short-profile-page/short-profile-page.component').then((component) => component.ShortProfilePageComponent),
    title: 'Kurzprofil | Benjamin Bennewitz Portfolio',
  },
  {
    path: 'danke',
    loadComponent: () => import('./pages/thank-you-page/thank-you-page.component').then((component) => component.ThankYouPageComponent),
    title: 'Danke | Benjamin Bennewitz Portfolio',
  },
  {
    path: 'impressum',
    loadComponent: () => import('./pages/imprint-page/imprint-page.component').then((component) => component.ImprintPageComponent),
    title: 'Impressum | Benjamin Bennewitz',
  },
  {
    path: 'datenschutz',
    loadComponent: () => import('./pages/privacy-page/privacy-page.component').then((component) => component.PrivacyPageComponent),
    title: 'Datenschutz | Benjamin Bennewitz',
    data: { hideFooter: true },
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found-page/not-found-page.component').then((component) => component.NotFoundPageComponent),
    title: '404 | Benjamin Bennewitz Portfolio',
  },
];
