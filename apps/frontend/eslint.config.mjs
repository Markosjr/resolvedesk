import tseslint from 'typescript-eslint';
export default tseslint.config(...tseslint.configs.recommended,{files:['**/*.tsx','**/*.ts'],rules:{'@typescript-eslint/no-explicit-any':'off'}});
