import Giscus from '@giscus/react';
export default function Comments() {
  return (
    <div className="mt-12 border-t dark:border-gray-700 pt-8">
      <h3 className="text-xl font-semibold mb-4 dark:text-white">💬 Discussions</h3>
      <Giscus repo="VOTRE_GITHUB/VOTRE_REPO" repoId="R_XXXXXXXXXXXXXX" category="Recettes" categoryId="DIC_XXXXXXXXXXXXXX" mapping="pathname" strict="1" reactionsEnabled="1" emitMetadata="0" inputPosition="top" theme="light" lang="fr" loading="lazy" />
      <p className="text-xs text-gray-400 mt-2">Configurez les identifiants sur <a href="https://giscus.app/fr" target="_blank" className="underline">giscus.app</a></p>
    </div>
  );
}
