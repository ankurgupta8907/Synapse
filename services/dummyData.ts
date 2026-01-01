import { LearningNode } from '../types';

export const DUMMY_NODES: LearningNode[] = [
  {
    id: 'root-1',
    parentId: null,
    label: 'Neural Networks',
    userQuery: 'How do Neural Networks work?',
    aiResponse: `
Neural networks are computing systems inspired by the biological neural networks that constitute animal brains.

### Key Concepts

1.  **Neurons (Nodes):** The basic unit of processing. It takes inputs, applies a weight, sums them up, adds a bias, and passes the result through an activation function.
2.  **Layers:**
    *   **Input Layer:** Receives raw data.
    *   **Hidden Layers:** Intermediate layers where computation happens.
    *   **Output Layer:** Produces the final result.
3.  **Weights & Biases:** Parameters that the network learns during training.

### The Mathematical Model

A single neuron's output $y$ is calculated as:

$$ y = f(\\sum_{i=1}^{n} w_i x_i + b) $$

Where:
*   $x_i$ are inputs
*   $w_i$ are weights
*   $b$ is bias
*   $f$ is the activation function (e.g., ReLU, Sigmoid)
    `,
    suggestedFollowUps: ['Activation Functions', 'Backpropagation', 'Loss Functions'],
    searchSources: [{ title: 'Neural network - Wikipedia', uri: 'https://en.wikipedia.org/wiki/Neural_network' }],
    timestamp: Date.now()
  },
  {
    id: 'child-1',
    parentId: 'root-1',
    label: 'Backpropagation',
    userQuery: 'Backpropagation',
    aiResponse: `
**Backpropagation** is the central mechanism by which neural networks learn. It is shorthand for "the backward propagation of errors."

It efficiently computes the gradient of the loss function with respect to the weights of the network.

### The Process
1.  **Forward Pass:** Calculate outputs and the loss (error).
2.  **Backward Pass:** Calculate the gradient of the loss function using the **Chain Rule**.
3.  **Update:** Adjust weights to minimize error using Gradient Descent.

$$ \\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial y} \\cdot \\frac{\\partial y}{\\partial z} \\cdot \\frac{\\partial z}{\\partial w} $$
    `,
    suggestedFollowUps: ['Gradient Descent', 'Vanishing Gradient Problem'],
    timestamp: Date.now() + 1000
  },
  {
    id: 'child-2',
    parentId: 'root-1',
    label: 'Activation Functions',
    userQuery: 'Activation Functions',
    aiResponse: `
Activation functions determine the output of a neural network model, its accuracy, and the computational efficiency of training a model. They introduce **non-linearity**.

### Common Types

| Function | Formula | Range |
| :--- | :--- | :--- |
| **Sigmoid** | $f(x) = \\frac{1}{1 + e^{-x}}$ | (0, 1) |
| **ReLU** | $f(x) = \\max(0, x)$ | [0, $\\infty$) |
| **Tanh** | $f(x) = \\frac{e^x - e^{-x}}{e^x + e^{-x}}$ | (-1, 1) |
    `,
    suggestedFollowUps: ['Leaky ReLU', 'Softmax'],
    timestamp: Date.now() + 2000
  },
  {
    id: 'child-1-1',
    parentId: 'child-1',
    label: 'Gradient Descent',
    userQuery: 'Gradient Descent',
    aiResponse: 'Gradient descent is an optimization algorithm used to minimize some function by iteratively moving in the direction of steepest descent as defined by the negative of the gradient.',
    suggestedFollowUps: ['Stochastic Gradient Descent', 'Learning Rate'],
    timestamp: Date.now() + 3000
  }
];