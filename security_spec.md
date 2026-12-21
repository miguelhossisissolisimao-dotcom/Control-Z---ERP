# Especificação de Segurança — Control Z ERP

## 1. Invariantes de Dados e Acesso
1. **Default-Deny Global:** Nenhuma leitura ou escrita é permitida fora das regras explícitas.
2. **Identidade Verificada:** Todas as escritas e leituras exigem `request.auth != null` e `request.auth.token.email_verified == true`.
3. **Sem Auto-Promoção de Privilégios:** Um novo utilizador (excepto o e-mail de direcção inicial verificado `miguelhossisissolisimao@gmail.com`) apenas pode criar o seu perfil em `/users/{uid}` com `role: 'visualizador'` e `status: 'pendente'`. Apenas um `admin` pode alterar `role`, `status` ou `allowedModules`.
4. **Isolamento de PII:** Em `/users/{uid}`, apenas o próprio titular ou um `admin` pode ler o documento.
5. **Auditoria Imutável:** Em `/auditLogs/{logId}`, é proibida qualquer operação `update` ou `delete`. O `authorId` tem de coincidir com `request.auth.uid` e `createdAt == request.time`.
6. **Integridade Temporal:** `createdAt` e `updatedAt` são sempre validados contra `request.time`.
7. **Campos Imutáveis e Chaves Estritas:** `createdBy` e `createdAt` são imutáveis após criação; nenhuma sombra de campo (`ghost fields`) é aceite graças a `hasAll` / `hasOnly` e `affectedKeys().hasOnly(...)`.
8. **Hardening de IDs:** Todos os IDs de documento nas operações `get`, `create`, `update`, `delete` cumprem `^[a-zA-Z0-9_\-]+$` e comprimento `<= 128`.

## 2. Payloads de Teste ("Dirty Dozen")
1. **Auto-promoção de cargo:** Novo utilizador cria `/users/u2` com `role: 'admin'`, `status: 'activo'` -> **PERMISSION_DENIED**.
2. **Email spoofing sem verificação:** Token com `email: 'miguelhossisissolisimao@gmail.com'` mas `email_verified: false` -> **PERMISSION_DENIED**.
3. **Shadow field em cliente:** `create /clients/c1` com campo extra `isVerified: true` -> **PERMISSION_DENIED**.
4. **Falsificação de autor:** `create /sales/s1` com `createdBy: 'outro-uid'` -> **PERMISSION_DENIED**.
5. **Falsificação temporal:** `create /transactions/t1` com `createdAt` diferente de `request.time` -> **PERMISSION_DENIED**.
6. **ID Poisoning:** `create /clients/<string 200 chars com espaços>` -> **PERMISSION_DENIED**.
7. **Mutação de auditoria:** `update` ou `delete` em `/auditLogs/log1` mesmo por `admin` -> **PERMISSION_DENIED**.
8. **Leitura de perfil alheio:** Utilizador não-admin executa `get /users/outroUid` -> **PERMISSION_DENIED**.
9. **Value Poisoning:** `update /sales/s1` com `totalAmount: "mil"` (string em vez de number) -> **PERMISSION_DENIED**.
10. **Unbounded array:** `create /documents/d1` com `items` contendo 100 elementos (> 20) -> **PERMISSION_DENIED**.
11. **Utilizador pendente a escrever dados:** Perfil com `status: 'pendente'` tenta `create /clients/c2` -> **PERMISSION_DENIED**.
12. **Remoção de campo obrigatório / lista de clientes sem auth:** Pedido anónimo `list /clients` -> **PERMISSION_DENIED**.
