// 함수 반환 규칙(v5 필수 규칙) 검사용 ESLint 사용자 규칙.
// - 함수마다 return 문은 정확히 1개, 함수 본문의 마지막 문장이어야 한다.
// - 반환 타입을 void로 선언할 수 없다.
// 화살표 함수의 식 본문(`() => x`)은 그 자체가 단일 반환이라 허용한다.
// 추적: SWR-016, docs/process/quality-gates.md
const FUNCTION_NODES = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'];

function checkFunction(context, node, returns) {
  const body = node.body;
  const isBlock = body && body.type === 'BlockStatement';
  if (isBlock) {
    const last = body.body[body.body.length - 1];
    if (returns.length !== 1 || !last || last.type !== 'ReturnStatement' || returns[0] !== last) {
      context.report({ node, messageId: 'singleReturn' });
    }
  }
  const annotation = node.returnType && node.returnType.typeAnnotation;
  if (annotation && annotation.type === 'TSVoidKeyword') {
    context.report({ node, messageId: 'noVoid' });
  }
  return true;
}

const singleReturn = {
  meta: {
    type: 'problem',
    messages: {
      singleReturn: '함수는 마지막 문장에서 한 번만 return해야 한다(v5 반환 규칙).',
      noVoid: '반환 타입 void 대신 정상 여부를 알 수 있는 값을 반환해야 한다(v5 반환 규칙).',
    },
    schema: [],
  },
  create(context) {
    const stack = [];
    const enter = () => stack.push([]);
    const leave = (node) => checkFunction(context, node, stack.pop());
    const handlers = {
      ReturnStatement(node) {
        const top = stack[stack.length - 1];
        if (top) top.push(node);
      },
    };
    for (const type of FUNCTION_NODES) {
      handlers[type] = enter;
      handlers[`${type}:exit`] = leave;
    }
    return handlers;
  },
};

export default { rules: { 'single-return': singleReturn } };
