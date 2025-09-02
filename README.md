# 🚀 Desafio prático - HelpDesk

Este projeto é uma API para um Sistema de Gerenciamento de Chamados, desenvolvido por mim como desafio prático para finalização do curso Full-Stack.
A aplicação simula um painel de gerenciamento de chamados completo, permitindo interações entre Administrador, Técnico e Cliente, com controle de usuários, chamados e status de atendimento.

---

## ✨ Funcionalidades

### 🔐 Autenticação e Autorização

- Criação de contas e autenticação de usuários via JWT.

- Perfis de usuários com permissões distintas:
  - Administrador: gerencia usuários, técnicos, clientes e visualiza todos os chamados.
  - Técnico: visualiza e gerencia chamados atribuídos a si.
  - Cliente: cria chamados e acompanha o status dos seus chamados.

📋 Gerenciamento de Chamados

- CRUD completo de chamados:
  - Criar
  - Visualizar
  - Atualizar
  - Deletar

- Status dos chamados:
  - Aberto
  - Em andamento
  - Concluído

- Atribuição de chamados a técnicos e controle de prioridades.

👥 Gerenciamento de Usuários

- Criar, editar e remover usuários com diferentes perfis.
- Controle de acesso baseado no perfil do usuário.

## 🛠️ Tecnologias e Ferramentas

### **Tecnologias e Recursos:**

- **Back-end Node.js:**
    - Framework: Express.js
    - Banco de dados: PostgreSQL
    - ORM: Prisma 
    
- **Testes:**
    - Framework de testes: Jest
    
- **Deploy:**
    - Deploy do back-end no **Render**.
    - Deploy do front-end: Netlify
    
- **Outros:**
    - Vite
    - Docker
    - TypeScript
    - Validação com Zod
    - JWT
    - TailwindCSS

---

## ✅ Como rodar o projeto localmente

### ⚙️ Instalação

1. Clone o repositório 🖥️:

```sh
git clone https://github.com/thiallymoura/helpdesk-api.git
cd helpdesk-api
```
   
2. Instale as dependências 📦:

```sh
npm install
```

3. Inicie os containers da aplicação e do banco de dados 🐳:
   
```sh
docker-compose up -d
```

### 🔧 Configuração

1. Crie o arquivo .env na raiz do projeto, seguindo o modelo disponível no arquivo .env-example:

```sh
cp .env-example .env
```

2. Edite o .env com as configurações necessárias, por exemplo:

```sh
# URL de conexão com o banco de dados PostgreSQL
DATABASE_URL="postgresql://usuario:senha@localhost:5432/nome_do_banco"
# Formato: postgresql://user:password@host:port/database?schema=public

# Chave secreta para geração de tokens JWT
JWT_SECRET="sua_chave_jwt_segura"

# Porta da aplicação
PORT=3000
```

### 🧱 Rodar Migrations (Criação das Tabelas)

```sh
npx prisma migrate dev
```

### 🚧 Desenvolvimento

Iniciar a aplicação em modo desenvolvimento 

```sh
npm run dev
```

### 🚀 Produção

Para construir e iniciar o servidor em modo de produção:

```sh
npm run build
npm start
```

Para Executar os testes 🛠️:

```sh
npm run test:dev
```

## ✅ Dicas Úteis

- Use ferramentas como Postman ou Insomnia para testar os endpoints.
- Todos os endpoints protegidos exigem um token válido no cabeçalho Authorization.


