<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Painel de ponto do RH

## Usar o painel em outra máquina

1. Execute `npm ci` ou `npm install`.
2. Se a API estiver em outro servidor, defina `VITE_API_URL` no `.env.local` apontando para a API já usada pelo RH. Exemplo `VITE_API_URL=http://servidor:3333`.
3. Execute `npm run dev` e entre com a conta do RH.

O menu **Escalas** aparece após o login. As escalas são gravadas pela API no banco configurado no servidor. Para consultar os mesmos cadastros em computadores diferentes, use a mesma API. Uma API com banco próprio terá seus próprios registros.

Em produção, um painel servido junto com a API pode usar `VITE_API_URL=/api` e encaminhar esse caminho ao backend. Configure o destino antes de executar `npm run build`.
