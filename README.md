# Trama

Lousa estratégica para organizar campanhas, funis e materiais de marketing. A interface usa React e Vite. O servidor Express integra o Gemini e o Stripe. A autenticação e os dados das lousas usam Firebase.

## Executar localmente

Use Node.js 22.13 ou superior da linha 22 e npm. Na raiz do projeto, execute no PowerShell

```powershell
npm ci
Copy-Item .env.example .env
Copy-Item firebase-applet-config.example.json firebase-applet-config.json
```

Preencha o arquivo local `firebase-applet-config.json` com a configuração do aplicativo web do Firebase e o identificador do banco Firestore. Para o banco padrão, mantenha `(default)`. Para usar a instância existente, copie o arquivo local configurado por um canal privado. Ao configurar outro projeto, revise os métodos de login, os domínios autorizados e o administrador em `src/config/plans.ts` e `firestore.rules` antes de publicar as regras.

Defina `GEMINI_API_KEY` no arquivo `.env` para habilitar a IA. Configure as variáveis do Stripe e `APP_PUBLIC_URL` se for usar pagamentos. Mantenha os arquivos locais de configuração fora do Git.

```sh
npm run dev
```

Abra [Trama local](http://localhost:3000). A variável `PORT` permite alterar a porta.

## Verificações

```sh
npm run lint
node --import tsx --test tests/flowEdit.test.ts
npm run build
```

O build gera a interface em `dist/`. As rotas de IA e pagamentos também precisam do servidor Express. As lousas e os anexos dos utilizadores não fazem parte do repositório.
