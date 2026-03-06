import { ServiceCategory } from '../types/trial';

export interface KnownServiceSeed {
  name: string;
  domain: string;
  alternate_domains?: string[];
  default_trial_days: number;
  cancellation_url?: string;
  category: ServiceCategory;
}

export const KNOWN_SERVICES: KnownServiceSeed[] = [
  { name: 'Netflix', domain: 'netflix.com', default_trial_days: 30, cancellation_url: 'https://www.netflix.com/cancelplan', category: 'streaming' },
  { name: 'Spotify', domain: 'spotify.com', default_trial_days: 30, cancellation_url: 'https://www.spotify.com/account/subscription/', category: 'streaming' },
  { name: 'Disney+', domain: 'disneyplus.com', default_trial_days: 7, category: 'streaming' },
  { name: 'YouTube Premium', domain: 'youtube.com', default_trial_days: 30, category: 'streaming' },
  { name: 'Apple TV+', domain: 'tv.apple.com', default_trial_days: 7, category: 'streaming' },
  { name: 'HBO Max', domain: 'max.com', alternate_domains: ['hbomax.com'], default_trial_days: 7, category: 'streaming' },
  { name: 'Hulu', domain: 'hulu.com', default_trial_days: 30, category: 'streaming' },
  { name: 'Amazon Prime', domain: 'amazon.com', default_trial_days: 30, category: 'streaming' },
  { name: 'Paramount+', domain: 'paramountplus.com', default_trial_days: 7, category: 'streaming' },
  { name: 'Peacock', domain: 'peacocktv.com', default_trial_days: 7, category: 'streaming' },

  { name: 'Notion', domain: 'notion.so', default_trial_days: 14, cancellation_url: 'https://www.notion.so/my-account', category: 'productivity' },
  { name: 'Slack', domain: 'slack.com', default_trial_days: 14, category: 'productivity' },
  { name: 'Asana', domain: 'asana.com', default_trial_days: 30, category: 'productivity' },
  { name: 'Monday.com', domain: 'monday.com', default_trial_days: 14, category: 'productivity' },
  { name: 'ClickUp', domain: 'clickup.com', default_trial_days: 14, category: 'productivity' },
  { name: 'Trello', domain: 'trello.com', default_trial_days: 14, category: 'productivity' },
  { name: 'Todoist', domain: 'todoist.com', default_trial_days: 30, category: 'productivity' },
  { name: 'Evernote', domain: 'evernote.com', default_trial_days: 14, category: 'productivity' },
  { name: 'Dropbox', domain: 'dropbox.com', default_trial_days: 30, cancellation_url: 'https://www.dropbox.com/account/plan', category: 'productivity' },
  { name: 'Google Workspace', domain: 'workspace.google.com', default_trial_days: 14, category: 'productivity' },

  { name: 'Figma', domain: 'figma.com', default_trial_days: 14, category: 'dev_tools' },
  { name: 'GitHub', domain: 'github.com', default_trial_days: 14, cancellation_url: 'https://github.com/settings/billing', category: 'dev_tools' },
  { name: 'GitLab', domain: 'gitlab.com', default_trial_days: 30, category: 'dev_tools' },
  { name: 'Vercel', domain: 'vercel.com', default_trial_days: 14, category: 'dev_tools' },
  { name: 'JetBrains', domain: 'jetbrains.com', default_trial_days: 30, category: 'dev_tools' },
  { name: 'Postman', domain: 'postman.com', default_trial_days: 14, category: 'dev_tools' },
  { name: 'DataDog', domain: 'datadoghq.com', default_trial_days: 14, category: 'dev_tools' },
  { name: 'Sentry', domain: 'sentry.io', default_trial_days: 14, category: 'dev_tools' },
  { name: 'Linear', domain: 'linear.app', default_trial_days: 14, category: 'dev_tools' },
  { name: 'Render', domain: 'render.com', default_trial_days: 14, category: 'dev_tools' },

  { name: 'Adobe Creative Cloud', domain: 'adobe.com', default_trial_days: 7, cancellation_url: 'https://account.adobe.com/plans', category: 'productivity' },
  { name: 'Canva Pro', domain: 'canva.com', default_trial_days: 30, category: 'productivity' },
  { name: 'Grammarly', domain: 'grammarly.com', default_trial_days: 7, category: 'productivity' },
  { name: 'Zoom', domain: 'zoom.us', default_trial_days: 14, category: 'productivity' },
  { name: 'Microsoft 365', domain: 'microsoft.com', default_trial_days: 30, category: 'productivity' },

  { name: 'Headspace', domain: 'headspace.com', default_trial_days: 14, category: 'health' },
  { name: 'Calm', domain: 'calm.com', default_trial_days: 7, category: 'health' },
  { name: 'Peloton', domain: 'onepeloton.com', default_trial_days: 30, category: 'health' },
  { name: 'MyFitnessPal', domain: 'myfitnesspal.com', default_trial_days: 30, category: 'health' },
  { name: 'Noom', domain: 'noom.com', default_trial_days: 14, category: 'health' },

  { name: 'Coursera Plus', domain: 'coursera.org', default_trial_days: 7, category: 'education' },
  { name: 'Skillshare', domain: 'skillshare.com', default_trial_days: 7, category: 'education' },
  { name: 'LinkedIn Learning', domain: 'linkedin.com', default_trial_days: 30, category: 'education' },
  { name: 'Audible', domain: 'audible.com', default_trial_days: 30, category: 'education' },
  { name: 'Blinkist', domain: 'blinkist.com', default_trial_days: 7, category: 'education' },

  { name: 'NordVPN', domain: 'nordvpn.com', default_trial_days: 30, category: 'other' },
  { name: 'ExpressVPN', domain: 'expressvpn.com', default_trial_days: 30, category: 'other' },
  { name: 'Dashlane', domain: 'dashlane.com', default_trial_days: 30, category: 'other' },
  { name: '1Password', domain: '1password.com', default_trial_days: 14, category: 'other' },
  { name: 'ChatGPT Plus', domain: 'openai.com', default_trial_days: 14, category: 'dev_tools' },
];
