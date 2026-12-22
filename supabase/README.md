# Configuration de l'administration en ligne

L'administration et les mannequins utilisent Supabase pour partager les données entre les appareils.

1. Créez un projet Supabase et ouvrez son **SQL Editor**.
2. Exécutez le contenu de `setup.sql`. Le script crée les tables et le stockage de la galerie, importe les photos de démonstration si la galerie est vide, puis recharge le cache de schéma PostgREST. Si vous l'aviez déjà exécuté, relancez-le après cette mise à jour.
3. Dans **Authentication > Users**, créez le compte de l'administrateur avec son adresse e-mail et son mot de passe. Désactivez l'inscription publique dans les paramètres d'authentification.
4. Copiez l'UUID de cet utilisateur et exécutez dans le SQL Editor :

   ```sql
   insert into public.admin_users (user_id)
   values ('UUID-DE-L-ADMIN');
   ```

5. Dans les paramètres API du projet Supabase, copiez l'URL du projet et la clé `anon`/publishable. Créez un fichier `.env` à la racine du projet, puis renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
6. Redémarrez le serveur ou redéployez le site. L'administrateur se connecte sur `/admin` avec son adresse e-mail et son mot de passe.

La clé `service_role` ne doit jamais être utilisée dans l'application ou publiée dans le dépôt. La table et le stockage limitent les écritures aux utilisateurs inscrits dans `admin_users`. Les informations privées et la photo en pied ne sont pas incluses dans la vue publique des mannequins.
