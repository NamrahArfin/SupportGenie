import ast
import operator
import logging

logger = logging.getLogger("supportgenie.calculator")

class SafeCalculator:
    """
    Evaluates math expressions safely by parsing them into an Abstract Syntax Tree (AST)
    and only executing allowed arithmetic operations.
    """
    # Supported AST operator nodes mapped to Python operator functions
    OPERATORS = {
        ast.Add: operator.add,
        ast.Sub: operator.sub,
        ast.Mult: operator.mul,
        ast.Div: operator.truediv,
        ast.Pow: operator.pow,
        ast.Mod: operator.mod,
        ast.USub: operator.neg,
        ast.UAdd: operator.pos
    }

    def evaluate(self, expression: str) -> str:
        # Pre-process expressions (e.g., handles percentages or basic symbols)
        expression = expression.strip().replace("x", "*").replace("X", "*")
        
        # Support percentage calculations (e.g., "50% of 200" or "50 % 200")
        if "of" in expression.lower():
            # e.g., "15% of 200" -> "0.15 * 200"
            parts = expression.lower().split("of")
            if len(parts) == 2:
                left = parts[0].replace("%", "").strip()
                right = parts[1].strip()
                try:
                    expression = f"({left} / 100) * {right}"
                except Exception:
                    pass

        # Handle simple % conversion (e.g. 5% -> 5 / 100) if it is a trailing %
        if expression.endswith("%"):
            try:
                expression = f"{expression[:-1].strip()} / 100"
            except Exception:
                pass

        try:
            tree = ast.parse(expression, mode='eval')
            result = self._eval_node(tree.body)
            # Format float representations nicely
            if isinstance(result, float) and result.is_integer():
                result = int(result)
            return str(result)
        except ZeroDivisionError:
            return "Error: Division by zero is undefined."
        except Exception as e:
            logger.error(f"Calculator evaluation failed for expression: '{expression}': {str(e)}")
            return f"Error: Cannot evaluate expression '{expression}'. Please make sure it is a valid mathematical expression."

    def _eval_node(self, node):
        if isinstance(node, ast.Constant):  # Python 3.8+
            if isinstance(node.value, (int, float)):
                return node.value
            raise TypeError(f"Unsupported constant type: {type(node.value)}")
        elif isinstance(node, ast.Num):  # Legacy fallback
            return node.n
        elif isinstance(node, ast.BinOp):
            left = self._eval_node(node.left)
            right = self._eval_node(node.right)
            op_type = type(node.op)
            
            if op_type in self.OPERATORS:
                # Add safety bounds for exponential growth to prevent hangs/denial of service
                if op_type == ast.Pow:
                    if abs(left) > 10000 or abs(right) > 100:
                        raise ValueError("Exponent or base is too large to calculate safely.")
                return self.OPERATORS[op_type](left, right)
            raise TypeError(f"Unsupported binary operator: {op_type}")
        elif isinstance(node, ast.UnaryOp):
            operand = self._eval_node(node.operand)
            op_type = type(node.op)
            if op_type in self.OPERATORS:
                return self.OPERATORS[op_type](operand)
            raise TypeError(f"Unsupported unary operator: {op_type}")
        else:
            raise TypeError(f"Unsupported expression element: {type(node)}")

calculator = SafeCalculator()
