import fs from 'fs';
import yaml from 'js-yaml';

export interface DbConfig {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
}

export interface AppConfig {
  host: string;
  port: number;
  database: DbConfig;
}

const CONFIG_PATH = process.env.MYWEBAPP_CONFIG ?? '/etc/mywebapp/config.yaml';

export function loadConfig(): AppConfig {
  const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
  return yaml.load(raw) as AppConfig;
}
