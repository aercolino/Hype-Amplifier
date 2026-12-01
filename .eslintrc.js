module.exports = {
  parser: '@babel/eslint-parser',
  env: {
    browser: true,
  },
  extends: [
    'google',
  ],
  rules: {
    'require-jsdoc': 'off',
    'indent': [
      'error',
      2,
      {
        CallExpression: {arguments: 2},
        FunctionDeclaration: {body: 1, parameters: 2},
        FunctionExpression: {body: 1, parameters: 2},
        MemberExpression: 1,
        ObjectExpression: 1,
        SwitchCase: 1,
        ignoredNodes: ['ConditionalExpression'],
        flatTernaryExpressions: false,
        offsetTernaryExpressions: false,
        ignoreComments: false,
      },
    ],
    'max-len': ['error', {code: 160, ignoreTemplateLiterals: true}],
  },
};
