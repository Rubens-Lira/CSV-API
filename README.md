# 🚀 JSON Converter & Local Storage API

API robusta em Node.js e TypeScript para conversão de CSV para JSON, com gerenciamento inteligente de arquivos por apelidos (aliases) e persistência em banco de dados local.

## 🛠️ Tecnologias
* **Node.js + Express + TypeScript**
* **Multer:** Uploads com renomeação via UUID para evitar conflitos.
* **CSV-Parser:** Processamento via Streams (baixo consumo de memória).
* **FS (File System):** Sincronização entre arquivos físicos e metadados JSON.

---

## 🛣️ Rotas e Funcionalidades

### 1. Conversão Instantânea (Volátil)
Ideal para processamento rápido. O arquivo é convertido e **deletado automaticamente** após a resposta.
* **POST** `/convert`
* **Body (Multipart):** Campo `file` com arquivo `.csv`.

### 2. Upload e Persistência (Com Cache/Banco)
Salva o arquivo e associa a um apelido. Se o apelido já existir, a API **substitui o arquivo antigo**, apagando-o do disco para economizar espaço.
* **POST** `/upload`
* **Body (Multipart):** `file` (arquivo) e `customerName` (apelido opcional).

### 3. Gerenciamento e Leitura
* **GET** `/list`: Lista todos os apelidos salvos e seus respectivos UUIDs.
* **GET** `/read/:name`: Lê e converte o CSV salvo baseado no apelido.
* **DELETE** `/delete/:name`: Remove o registro do banco e apaga o arquivo físico do servidor.

---

## 📂 Estrutura Automática
Ao rodar o projeto, a API garante a existência de:
* `/uploads`: Pasta onde os arquivos CSV originais ficam guardados.
* `database.json`: Nosso "banco de dados" que mapeia apelidos para os nomes reais dos arquivos.



## 💻 Como Iniciar
1. Instale as dependências: `npm install`
2. Inicie o servidor: `npm run dev`
*A API estará disponível em `http://localhost:3000`*

> **Nota sobre Encoding:** Configurado para **UTF-8**, suportando caracteres especiais e acentuação brasileira em nomes de arquivos e conteúdo.
