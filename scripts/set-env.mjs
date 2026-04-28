import { writeFileSync, mkdirSync } from 'fs';

const token = process.env['GITHUB_TOKEN'] ?? '';

const content = `export const environment = {
  githubToken: '${token}',
};
`;

mkdirSync('src/environments', { recursive: true });
writeFileSync('src/environments/environment.prod.ts', content);

console.log(`environment.prod.ts written (token ${token ? 'present' : 'empty'})`);
