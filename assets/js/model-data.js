/*
 * neural.atlas — model reference data
 * Model architecture notes and code sketches adapted from the uploaded prototype.
 * Educational reference material; code is intentionally compact and not a training package.
 */
export const MODELS = [
            {
                id: 'softmax',
                index: '01',
                group: 'core',
                name: 'Softmax',
                fullName: 'Softmax Regression',
                domain: 'Foundational',
                year: '1959',
                essence: 'Linear projection of raw features into normalized class probabilities.',
                dataset: 'MNIST (28×28)',
                connected: ['mlp'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <circle cx="14" cy="10" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="14" cy="22" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="14" cy="34" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <line x1="17" y1="10" x2="56" y2="16" stroke="currentColor" stroke-opacity="0.3"/>
                        <line x1="17" y1="22" x2="56" y2="16" stroke="currentColor" stroke-opacity="0.3"/>
                        <line x1="17" y1="34" x2="56" y2="28" stroke="currentColor" stroke-opacity="0.3"/>
                        <line x1="17" y1="22" x2="56" y2="28" stroke="currentColor" stroke-opacity="0.3"/>
                        <rect x="58" y="10" width="22" height="24" rx="4" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.8"/>
                        <text x="69" y="25" text-anchor="middle" fill="currentColor" font-size="8" font-family="JetBrains Mono">σ</text>
                        <line x1="80" y1="17" x2="98" y2="17" stroke="currentColor" stroke-opacity="0.5"/>
                        <line x1="80" y1="27" x2="108" y2="27" stroke="currentColor" stroke-width="2" stroke-opacity="0.9"/>
                    </svg>`,
                coreTech: `Softmax Regression generalizes logistic regression to multi-class classification. It computes a single affine score (logit) per class via a weight matrix W and bias b, then exponentiates and normalizes those logits so they form a valid categorical probability distribution summing to 1.`,
                deeperNotes: [
                    { label: 'Numerical Stability', text: 'Subtracting max(z) from every logit before exponentiating prevents float overflow without altering the output distribution: softmax(z) = softmax(z - max(z)).' },
                    { label: 'Cross-Entropy & Convexity', text: 'For a fixed linear parameterization, cross-entropy gives a convex objective. Strict convexity and uniqueness are not guaranteed in every dataset or parameterization; the decision boundaries are still linear hyperplanes.' },
                    { label: 'Temperature Scaling', text: 'Dividing logits by T > 1 softens probabilities (higher entropy); T → 0 sharpens the distribution toward an argmax one-hot spike.' }
                ],
                pipeline: [
                    { stage: 'Input Image', shape: '[B, 1, 28, 28]', detail: 'Grayscale MNIST digit tensor normalized to [0, 1].' },
                    { stage: 'Flatten', shape: '[B, 784]', detail: 'Unrolls 2D spatial pixels into a 1D feature vector, discarding 2D neighborhood geometry.' },
                    { stage: 'Linear Projection', shape: '[B, 10]', detail: 'Computes raw class logits z = xWᵀ + b across 10 digit classes.' },
                    { stage: 'Softmax', shape: '[B, 10]', detail: 'Normalizes logits into probabilities p_i = exp(z_i) / Σ exp(z_j) with Σ p_i = 1.' }
                ],
                pytorch: `import torch
import torch.nn as nn

class SoftmaxClassifier(nn.Module):
    def __init__(self, in_features=784, num_classes=10):
        super().__init__()
        self.linear = nn.Linear(in_features, num_classes)

    def forward(self, x):
        # x: [B, 1, 28, 28] (MNIST)
        x = x.flatten(1)        # -> [B, 784]
        logits = self.linear(x) # -> [B, 10]
        return logits           # Pass raw logits to a loss instance: loss_fn(logits, y)

# Inference probabilities with temperature T:
# probs = torch.softmax(logits / T, dim=-1)`,
                pseudocode: `ALGORITHM SoftmaxForward(X, W, b, T=1.0):
  1. Flatten X from [B, 1, 28, 28] to [B, 784]
  2. Compute logits: Z ← X · Wᵀ + b             # [B, 10]
  3. Scale & stabilize: Z_s ← (Z - max(Z)) / T
  4. Exponentiate: E ← exp(Z_s)
  5. Normalize: P ← E / sum(E, axis=-1)         # [B, 10]
  6. RETURN P`
            },
            {
                id: 'mlp',
                index: '02',
                group: 'core',
                name: 'MLP',
                fullName: 'Multi-Layer Perceptron',
                domain: 'Foundational',
                year: '1986',
                essence: 'Stacked dense layers with non-linear activations to carve curved decision boundaries.',
                dataset: '2D XOR / Ring & MNIST',
                connected: ['softmax', 'cnn'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <circle cx="16" cy="12" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="16" cy="32" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="60" cy="8" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="60" cy="22" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="60" cy="36" r="2.5" stroke="currentColor" stroke-width="1.2"/>
                        <circle cx="104" cy="22" r="2.5" fill="currentColor"/>
                        <path d="M19 12 L57 8 M19 12 L57 22 M19 12 L57 36 M19 32 L57 8 M19 32 L57 22 M19 32 L57 36" stroke="currentColor" stroke-opacity="0.28"/>
                        <path d="M63 8 L101 22 M63 22 L101 22 M63 36 L101 22" stroke="currentColor" stroke-opacity="0.45"/>
                    </svg>`,
                coreTech: `An MLP inserts one or more hidden fully-connected layers separated by non-linear activation functions (such as ReLU or GELU). Without non-linearity, stacked linear layers collapse into a single matrix multiplication; with it, the network bends feature space to separate non-linearly separable data.`,
                deeperNotes: [
                    { label: 'Universal Approximation', text: 'A single sufficiently wide hidden layer with a non-polynomial activation can approximate any continuous function on a compact domain—though depth is exponentially more parameter-efficient.' },
                    { label: 'ReLU vs GELU', text: 'ReLU(x) = max(0, x) prevents vanishing gradients for positive activations; GELU weights inputs smoothly by their Gaussian percentile and is standard in modern Transformers and ConvNeXt.' },
                    { label: 'Why Images Need More', text: 'Connecting every pixel to every hidden neuron ignores 2D spatial proximity and explodes parameter count on high-resolution images.' }
                ],
                pipeline: [
                    { stage: 'Flattened Input', shape: '[B, 784]', detail: 'MNIST 28×28 image flattened into a 784-dimensional vector.' },
                    { stage: 'Hidden 1 + GELU', shape: '[B, 256]', detail: 'Projects into 256-dim latent space and applies smooth non-linearity.' },
                    { stage: 'Dropout + Hidden 2', shape: '[B, 128]', detail: 'Regularizes co-adapted neurons and refines hierarchical feature combinations.' },
                    { stage: 'Output Head', shape: '[B, 10]', detail: 'Linear projection to 10 class logits.' }
                ],
                pytorch: `import torch
import torch.nn as nn

class MNIST_MLP(nn.Module):
    def __init__(self, in_dim=784, hidden=256, num_classes=10):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_dim, hidden),
            nn.GELU(),
            nn.Dropout(0.2),
            nn.Linear(hidden, 128),
            nn.GELU(),
            nn.Linear(128, num_classes)
        )

    def forward(self, x):
        # x: [B, 1, 28, 28]
        x = x.flatten(1)        # -> [B, 784]
        return self.net(x)      # -> [B, 10]`,
                pseudocode: `ALGORITHM MLPForward(X, params):
  1. h0 ← Flatten(X)                            # [B, 784]
  2. h1 ← GELU(h0 · W1ᵀ + b1)                   # [B, 256]
  3. h2 ← GELU(Dropout(h1) · W2ᵀ + b2)          # [B, 128]
  4. logits ← h2 · W3ᵀ + b3                     # [B, 10]
  5. RETURN logits`
            },
            {
                id: 'cnn',
                index: '03',
                group: 'core',
                name: 'CNN',
                fullName: 'Convolutional Neural Network',
                domain: 'Vision',
                year: '1998',
                essence: 'Shared local spatial kernels and pooling that build translation-equivariant visual hierarchies.',
                dataset: 'MNIST (2D Feature Maps)',
                connected: ['mlp', 'vit', 'convnext'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <rect x="8" y="6" width="28" height="32" rx="2" stroke="currentColor" stroke-opacity="0.4"/>
                        <rect x="14" y="12" width="10" height="10" rx="1" stroke="currentColor" stroke-width="1.4"/>
                        <line x1="24" y1="12" x2="54" y2="16" stroke="currentColor" stroke-opacity="0.4" stroke-dasharray="2 2"/>
                        <line x1="24" y1="22" x2="54" y2="20" stroke="currentColor" stroke-opacity="0.4" stroke-dasharray="2 2"/>
                        <rect x="52" y="10" width="20" height="24" rx="2" stroke="currentColor" stroke-opacity="0.7"/>
                        <rect x="56" y="14" width="20" height="24" rx="2" stroke="currentColor" stroke-opacity="0.4"/>
                        <rect x="92" y="15" width="16" height="14" rx="2" stroke="currentColor" stroke-width="1.3"/>
                    </svg>`,
                coreTech: `CNNs exploit the 2D grid structure of images through two strong inductive biases: local receptive fields (each neuron only looks at a small spatial neighborhood like 3×3) and weight sharing (the same filter slides across every spatial location).`,
                deeperNotes: [
                    { label: 'Translation Equivariance', text: 'If an edge or digit shifts by (Δx, Δy) in the input image, its activation shifts by the exact same offset in the feature map—making CNNs remarkably data-efficient.' },
                    { label: 'Hierarchical Receptive Fields', text: 'Stacking 3×3 convolutions with 2×2 pooling expands the effective receptive field exponentially: shallow layers detect edges, middle layers detect strokes/textures, deep layers detect whole objects.' },
                    { label: 'The Locality Trade-off', text: 'Because early layers only see local patches, capturing global relationships across distant corners of an image requires many stacked layers.' }
                ],
                pipeline: [
                    { stage: '2D Image Tensor', shape: '[B, 1, 28, 28]', detail: 'Preserves 2D spatial layout of the MNIST digit.' },
                    { stage: 'Conv 3×3 + BN + ReLU', shape: '[B, 32, 28, 28]', detail: '32 learned 3×3 filters extract local edges and strokes.' },
                    { stage: 'MaxPool 2×2 + Conv 2', shape: '[B, 64, 14, 14]', detail: 'Downsamples resolution to expand receptive field and build higher-level motifs.' },
                    { stage: 'Global Avg Pool + FC', shape: '[B, 10]', detail: 'Aggregates spatial maps into a 64-dim descriptor and classifies.' }
                ],
                pytorch: `import torch
import torch.nn as nn

class MNIST_CNN(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),                     # -> [B, 32, 14, 14]
            nn.Conv2d(32, 64, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.AdaptiveAvgPool2d((1, 1))         # -> [B, 64, 1, 1]
        )
        self.head = nn.Linear(64, num_classes)

    def forward(self, x):
        # x: [B, 1, 28, 28]
        feat = self.features(x).flatten(1)       # -> [B, 64]
        return self.head(feat)                   # -> [B, 10]`,
                pseudocode: `ALGORITHM Conv2DForward(X, K1, K2):
  1. F1 ← ReLU(BatchNorm(Conv3x3(X, K1)))       # [B, 32, 28, 28]
  2. P1 ← MaxPool2x2(F1)                        # [B, 32, 14, 14]
  3. F2 ← ReLU(BatchNorm(Conv3x3(P1, K2)))      # [B, 64, 14, 14]
  4. v  ← GlobalAveragePool(F2)                 # [B, 64]
  5. RETURN Linear(v)                           # [B, 10]`
            },
            {
                id: 'vit',
                index: '04',
                group: 'core',
                name: 'ViT',
                fullName: 'Vision Transformer',
                domain: 'Vision',
                year: '2020',
                essence: 'Treats fixed 16×16 image patches as tokens processed by global multi-head self-attention.',
                dataset: 'ImageNet (224×224)',
                connected: ['cnn', 'bert', 'convnext'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <rect x="8" y="8" width="12" height="12" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="20" y="8" width="12" height="12" stroke="currentColor" stroke-opacity="0.9"/>
                        <rect x="8" y="20" width="12" height="12" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="20" y="20" width="12" height="12" stroke="currentColor" stroke-opacity="0.5"/>
                        <path d="M36 20 L52 20" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="56" y="15" width="8" height="10" rx="1.5" fill="currentColor" fill-opacity="0.7"/>
                        <rect x="68" y="15" width="8" height="10" rx="1.5" stroke="currentColor"/>
                        <rect x="80" y="15" width="8" height="10" rx="1.5" stroke="currentColor"/>
                        <rect x="92" y="15" width="8" height="10" rx="1.5" stroke="currentColor"/>
                        <path d="M60 14 Q78 3 96 14" stroke="currentColor" stroke-opacity="0.6"/>
                        <path d="M72 26 Q84 36 96 26" stroke="currentColor" stroke-opacity="0.35"/>
                    </svg>`,
                coreTech: `Vision Transformer dispenses with convolutions entirely. It slices an image into non-overlapping patches (e.g. 16×16), linearly embeds each patch into a token vector, adds learnable positional embeddings, prepends a [CLS] token, and passes the sequence through a standard Transformer encoder.`,
                deeperNotes: [
                    { label: 'Global Receptive Field from Layer 1', text: 'Via Scaled Dot-Product Attention—softmax(QKᵀ / √d_k)V—every patch directly attends to every other patch in the image from the very first block.' },
                    { label: 'Inductive Bias vs Scale', text: 'Because ViT lacks built-in translation equivariance and locality, it underperforms CNNs on tiny datasets unless pretrained at scale or heavily regularized.' },
                    { label: 'Token Unification', text: 'Representing images as token sequences unlocks seamless multimodal architectures where text and visual tokens share the same Transformer backbone.' }
                ],
                pipeline: [
                    { stage: 'RGB Image', shape: '[B, 3, 224, 224]', detail: 'Standard high-resolution ImageNet input tensor.' },
                    { stage: 'Patchify (16×16)', shape: '[B, 196, 768]', detail: 'Strided 16×16 conv splits image into 14×14 = 196 patch embeddings.' },
                    { stage: '[CLS] + Pos Embed', shape: '[B, 197, 768]', detail: 'Prepends learnable [CLS] token and adds 1D positional encodings.' },
                    { stage: 'Transformer Encoder', shape: '[B, 197, 768]', detail: '12 Pre-LN blocks of Multi-Head Self-Attention + 4× GELU MLP.' },
                    { stage: '[CLS] Head', shape: '[B, 1000]', detail: 'Extracts final [CLS] token state for classification.' }
                ],
                pytorch: `import torch
import torch.nn as nn

class VisionTransformer(nn.Module):
    def __init__(self, img_size=224, patch=16, dim=768, depth=12, heads=12, classes=1000):
        super().__init__()
        n_patches = (img_size // patch) ** 2
        self.patch_embed = nn.Conv2d(3, dim, kernel_size=patch, stride=patch)
        self.cls_token = nn.Parameter(torch.zeros(1, 1, dim))
        self.pos_embed = nn.Parameter(torch.randn(1, n_patches + 1, dim) * 0.02)
        layer = nn.TransformerEncoderLayer(
            d_model=dim, nhead=heads, dim_feedforward=dim * 4,
            activation="gelu", batch_first=True, norm_first=True
        )
        self.encoder = nn.TransformerEncoder(layer, num_layers=depth)
        self.head = nn.Linear(dim, classes)

    def forward(self, x):
        # x: [B, 3, 224, 224]
        x = self.patch_embed(x).flatten(2).transpose(1, 2)  # -> [B, 196, 768]
        cls = self.cls_token.expand(x.size(0), -1, -1)      # -> [B, 1, 768]
        x = torch.cat([cls, x], dim=1) + self.pos_embed     # -> [B, 197, 768]
        x = self.encoder(x)                                 # -> [B, 197, 768]
        return self.head(x[:, 0])                           # -> [B, 1000]`,
                pseudocode: `ALGORITHM ViTForward(Image):
  1. Patches ← SplitAndProject(Image, P=16)     # [B, 196, D]
  2. Tokens  ← Concat([CLS], Patches) + E_pos   # [B, 197, D]
  3. FOR l = 1 TO L:
       Tokens ← Tokens + MHSA(LayerNorm(Tokens))
       Tokens ← Tokens + MLP(LayerNorm(Tokens))
  4. RETURN Linear(LayerNorm(Tokens[:, 0]))     # [B, Classes]`
            },
            {
                id: 'bert',
                index: '05',
                group: 'extra',
                name: 'BERT',
                fullName: 'Bidirectional Encoder Representations from Transformers',
                domain: 'NLP',
                year: '2018',
                essence: 'Deep bidirectional Transformer encoder pretrained via Masked Language Modeling.',
                dataset: 'English Text / MLM',
                connected: ['vit'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <rect x="8" y="24" width="18" height="10" rx="2" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="34" y="24" width="18" height="10" rx="2" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="60" y="24" width="22" height="10" rx="2" stroke="currentColor" stroke-dasharray="2 2"/>
                        <rect x="90" y="24" width="18" height="10" rx="2" stroke="currentColor" stroke-opacity="0.5"/>
                        <path d="M17 23 Q44 4 71 23" stroke="currentColor" stroke-opacity="0.7"/>
                        <path d="M43 23 Q57 10 71 23" stroke="currentColor" stroke-opacity="0.8"/>
                        <path d="M99 23 Q85 10 71 23" stroke="currentColor" stroke-opacity="0.8"/>
                    </svg>`,
                coreTech: `Unlike left-to-right causal language models, BERT uses an unmasked bidirectional Transformer encoder. During pretraining, 15% of token positions are selected for prediction: 80% of selected tokens become [MASK], 10% are replaced by a random token, and 10% are left unchanged. Predictions use both left and right context.`,
                deeperNotes: [
                    { label: 'Contextual Embeddings', text: 'The word "bank" receives a completely different vector in "river bank" vs "bank account" because multi-head self-attention dynamically mixes surrounding token representations.' },
                    { label: 'Pretrain-Then-Finetune', text: 'One general-purpose pretrained encoder can be fine-tuned with a single linear head for sentiment analysis, NER, question answering, and semantic similarity.' },
                    { label: 'Bridge to ViT', text: 'BERT proved that pure self-attention encoders learn universal representations—the exact architectural blueprint ViT later adapted for image patches.' }
                ],
                pipeline: [
                    { stage: 'Token IDs', shape: '[B, L]', detail: 'WordPiece subword sequence framed with [CLS] and [SEP] tokens.' },
                    { stage: 'Summed Embeddings', shape: '[B, L, 768]', detail: 'Adds Token + Positional + Segment embeddings.' },
                    { stage: 'Bidirectional Encoder', shape: '[B, L, 768]', detail: '12 stacked Multi-Head Self-Attention + FFN layers with full L×L visibility.' },
                    { stage: 'MLM / Task Head', shape: '[B, L, Vocab]', detail: 'Projects masked positions to vocabulary logits (or [CLS] to task classes).' }
                ],
                pytorch: `import torch
import torch.nn as nn

class BertEncoderLayer(nn.Module):
    def __init__(self, dim=768, heads=12, ff_dim=3072):
        super().__init__()
        self.attn = nn.MultiheadAttention(dim, heads, batch_first=True)
        self.norm1 = nn.LayerNorm(dim)
        self.ffn = nn.Sequential(
            nn.Linear(dim, ff_dim),
            nn.GELU(),
            nn.Linear(ff_dim, dim)
        )
        self.norm2 = nn.LayerNorm(dim)

    def forward(self, x, pad_mask=None):
        # x: [B, L, 768] — no causal mask (fully bidirectional)
        h, _ = self.attn(x, x, x, key_padding_mask=pad_mask)
        x = self.norm1(x + h)
        x = self.norm2(x + self.ffn(x))
        return x`,
                pseudocode: `ALGORITHM BertMLMForward(Tokens):
  1. H ← E_tok[Tokens] + E_pos + E_seg          # [B, L, 768]
  2. FOR l = 1 TO 12:
       A ← MultiHeadSelfAttention(H, H, H)      # Full bidirectional
       H ← LayerNorm(H + A)
       H ← LayerNorm(H + FFN(H))
  3. MaskedLogits ← H[mask_idx] · E_tokᵀ        # [B, M, Vocab]
  4. RETURN Softmax(MaskedLogits)`
            },
            {
                id: 'convnext',
                index: '06',
                group: 'extra',
                name: 'ConvNeXt',
                fullName: 'ConvNeXt (Modernized ConvNet)',
                domain: 'Vision',
                year: '2022',
                essence: 'Modernizes a pure ResNet with ViT macro/micro principles—7×7 depthwise convs, LayerNorm, and GELU.',
                dataset: 'ImageNet (224×224)',
                connected: ['cnn', 'vit'],
                svgMotif: `
                    <svg viewBox="0 0 120 44" class="w-full h-11 opacity-80" fill="none">
                        <rect x="10" y="10" width="24" height="24" rx="3" stroke="currentColor" stroke-opacity="0.8"/>
                        <line x1="18" y1="10" x2="18" y2="34" stroke="currentColor" stroke-opacity="0.25"/>
                        <line x1="26" y1="10" x2="26" y2="34" stroke="currentColor" stroke-opacity="0.25"/>
                        <line x1="10" y1="18" x2="34" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
                        <line x1="10" y1="26" x2="34" y2="26" stroke="currentColor" stroke-opacity="0.25"/>
                        <path d="M38 22 L52 22" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="54" y="6" width="16" height="32" rx="3" stroke="currentColor" stroke-opacity="0.9"/>
                        <path d="M70 22 L84 22" stroke="currentColor" stroke-opacity="0.5"/>
                        <rect x="86" y="14" width="20" height="16" rx="3" stroke="currentColor" stroke-opacity="0.7"/>
                    </svg>`,
                coreTech: `ConvNeXt starts from a standard ResNet-50 and systematically applies Vision Transformer design lessons—a 4×4 patchify stem, 3:3:9:3 block-depth ratio, large 7×7 depthwise convolutions, inverted bottlenecks, LayerNorm, and GELU—showing that a pure ConvNet can adopt Transformer-era design choices while keeping convolutional spatial mixing.`,
                deeperNotes: [
                    { label: '7×7 Depthwise Convolution', text: 'Separates spatial mixing (per-channel 7×7 kernel) from channel mixing (1×1 pointwise MLPs), mirroring how Swin/ViT separate spatial attention from channel FFNs.' },
                    { label: 'Inverted Bottleneck & Fewer Norms', text: 'Expands channels 4× inside the block (C → 4C → C) and replaces multiple BatchNorm+ReLU layers with a single LayerNorm and a single GELU.' },
                    { label: 'Linear Complexity Advantage', text: 'Retains convolutional translation equivariance. For fixed channel count and kernel size, the spatial depthwise-convolution work grows linearly with the number of image positions; pointwise channel mixing still depends on channel width.' }
                ],
                pipeline: [
                    { stage: 'RGB Image', shape: '[B, 3, 224, 224]', detail: 'Standard ImageNet input tensor.' },
                    { stage: '4×4 Patchify Stem', shape: '[B, 96, 56, 56]', detail: 'Non-overlapping 4×4 stride-4 conv + LayerNorm replaces ResNet stem.' },
                    { stage: '7×7 DWConv', shape: '[B, C, H, W]', detail: 'Large-kernel depthwise conv mixes spatial context per channel.' },
                    { stage: 'Inverted Bottleneck', shape: '[B, C → 4C → C]', detail: 'LayerNorm → 1×1 expand → GELU → 1×1 project + LayerScale residual.' },
                    { stage: 'GAP + LN + Linear', shape: '[B, 1000]', detail: 'Global average pooling across final stage features into class logits.' }
                ],
                pytorch: `import torch
import torch.nn as nn

class ConvNeXtBlock(nn.Module):
    def __init__(self, dim, layer_scale=1e-6):
        super().__init__()
        self.dwconv = nn.Conv2d(dim, dim, kernel_size=7, padding=3, groups=dim)
        self.norm = nn.LayerNorm(dim, eps=1e-6)
        self.pwconv1 = nn.Linear(dim, 4 * dim)
        self.act = nn.GELU()
        self.pwconv2 = nn.Linear(4 * dim, dim)
        self.gamma = nn.Parameter(layer_scale * torch.ones(dim))

    def forward(self, x):
        # x: [B, C, H, W]
        shortcut = x
        x = self.dwconv(x)                     # 7x7 spatial mixing
        x = x.permute(0, 2, 3, 1)              # -> [B, H, W, C]
        x = self.pwconv2(self.act(self.pwconv1(self.norm(x))))
        x = (self.gamma * x).permute(0, 3, 1, 2)
        return shortcut + x                    # -> [B, C, H, W]`,
                pseudocode: `ALGORITHM ConvNeXtBlock(X):
  1. H ← DepthwiseConv7x7(X)                    # Spatial mixing
  2. H ← LayerNorm(PermuteToChannelLast(H))     # [B, H, W, C]
  3. H ← Linear_4C_to_C(GELU(Linear_C_to_4C(H)))# Inverted bottleneck
  4. RETURN X + PermuteToChannelFirst(γ · H)    # Residual`
            }
        ];


export const MODEL_MAP = Object.fromEntries(MODELS.map((model) => [model.id, model]));

export const RELATIONS = [
  { from: 'softmax', to: 'mlp', kind: 'progression', label: 'adds hidden layers and nonlinear feature learning', short: 'Linear classifier → hidden feature learner' },
  { from: 'mlp', to: 'cnn', kind: 'inductive-bias', label: 'specializes dense learning with local receptive fields and shared kernels', short: 'Dense connections → spatial weight sharing' },
  { from: 'cnn', to: 'vit', kind: 'contrast', label: 'contrasts local convolutional mixing with global token attention', short: 'Local spatial mixing ↔ global token mixing' },
  { from: 'bert', to: 'vit', kind: 'transfer', label: 'carries the Transformer encoder / token recipe from text into vision', short: 'Text tokens → image patch tokens' },
  { from: 'cnn', to: 'convnext', kind: 'modernization', label: 'modernizes the ConvNet family while retaining convolutional inductive bias', short: 'Modernized convolutional backbone' },
  { from: 'vit', to: 'convnext', kind: 'influence', label: 'influences design choices such as patch stems, LayerNorm and GELU', short: 'Transformer-inspired ConvNet design' }
];

export const CONCEPTS = [
  { id: 'c-linear', label: 'Linear logits', connects: ['softmax'] },
  { id: 'c-nonlinear', label: 'Non-linearity', connects: ['mlp'] },
  { id: 'c-local', label: 'Local receptive fields', connects: ['cnn', 'convnext'] },
  { id: 'c-attention', label: 'Self-attention', connects: ['bert', 'vit'] },
  { id: 'c-hierarchy', label: 'Hierarchical features', connects: ['cnn', 'convnext'] }
];

export const EXPANSIONS = {
  softmax: {
    question: 'How do I turn a score for each class into a comparable probability distribution?',
    summary: 'A linear classifier followed by a normalization over classes. It is a strong baseline when a linear decision boundary is an acceptable inductive bias.',
    equations: [
      { label: 'Logits', value: 'z = Wx + b' },
      { label: 'Stable softmax', value: 'pᵢ = exp(zᵢ − max(z)) / Σⱼ exp(zⱼ − max(z))' },
      { label: 'Cross-entropy', value: 'L = −log pᵧ' }
    ],
    takeaways: [
      'Logits are unnormalized scores; probabilities are produced by softmax.',
      'Subtracting the maximum logit is a numerically stable transformation that leaves the distribution unchanged.',
      'Training commonly passes raw logits directly to cross-entropy; apply softmax separately when probabilities are needed for display.'
    ],
    pitfalls: [
      'Applying softmax before a loss function that expects logits (such as PyTorch CrossEntropyLoss) changes the intended computation.',
      'A high softmax probability is not, by itself, proof that a classifier is well calibrated.',
      'A linear classifier cannot express curved decision boundaries in the original feature space.'
    ],
    datasetNotes: 'MNIST is a useful first experiment: each image is 28×28 grayscale and belongs to one of ten digit classes. Flattening it to 784 values makes the model easy to implement, but removes explicit spatial structure.',
    trainingNotes: 'Train with minibatches, cross-entropy on logits, and an optimizer such as SGD or Adam. Track validation loss and accuracy; use temperature scaling on a held-out set if probability calibration is part of the task.',
    demoNote: 'The sliders operate on synthetic class logits. The probability bars, entropy, and temperature effect are computed live; this is not a trained MNIST classifier.',
    references: [
      { title: 'PyTorch — CrossEntropyLoss', url: 'https://pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html', note: 'Why the loss consumes logits' },
      { title: 'Stanford CS229 — Logistic Regression', url: 'https://cs229.stanford.edu/notes2022fall/main_notes.pdf', note: 'Linear probabilistic classification foundations' }
    ]
  },
  mlp: {
    question: 'What changes when a model can learn nonlinear combinations of input features?',
    summary: 'An MLP composes affine transformations with nonlinear activations. It can bend decision boundaries and learn intermediate representations, but fully connected layers do not encode image locality by default.',
    equations: [
      { label: 'Affine layer', value: 'h = Wx + b' },
      { label: 'Activation', value: 'a = φ(h)' },
      { label: 'Two-layer classifier', value: 'logits = W₂ φ(W₁x + b₁) + b₂' }
    ],
    takeaways: [
      'Without a nonlinear activation, stacked affine layers collapse into one affine transformation.',
      'Backpropagation applies the chain rule through the composed layers to compute parameter gradients.',
      'Dropout and weight decay are regularization tools; they do not replace validation.'
    ],
    pitfalls: [
      'A network with no nonlinear activation is still a linear model, regardless of depth.',
      'A wide MLP can memorize small datasets; evaluate on held-out data.',
      'Flattening images makes dense layers ignore the fact that nearby pixels are spatial neighbors.'
    ],
    datasetNotes: 'Start with a 2D synthetic dataset such as XOR or concentric rings to see why a linear boundary is insufficient. MNIST is the next step: flatten each 28×28 image to 784 features for a baseline MLP.',
    trainingNotes: 'Use logits with cross-entropy, minibatch optimization, and a validation split. Compare hidden widths, activation choices, and regularization while keeping the train/validation protocol fixed.',
    demoNote: 'The boundary view is a conceptual sketch of how model capacity changes the shape of a decision region. It does not report measured accuracy from a trained network.',
    references: [
      { title: 'Deep Learning — Goodfellow, Bengio & Courville', url: 'https://www.deeplearningbook.org/', note: 'Feedforward networks and backpropagation' },
      { title: 'PyTorch — nn.Linear', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Linear.html', note: 'Affine layer API' }
    ]
  },
  cnn: {
    question: 'How can an image model use local structure without learning a separate weight for every pixel connection?',
    summary: 'A CNN applies shared kernels over local neighborhoods. This gives it translation-equivariant feature extraction and a natural hierarchy from edges to textures to larger motifs.',
    equations: [
      { label: 'Convolution', value: 'Y[o,i,j] = Σc,u,v K[o,c,u,v] · X[c,i+u,j+v]' },
      { label: 'Output size', value: '⌊(H + 2P − D(K−1) − 1) / S + 1⌋' },
      { label: 'Parameters', value: 'Kₕ · Kᵥ · Cᵢₙ · Cₒᵤₜ + Cₒᵤₜ (with bias)' }
    ],
    takeaways: [
      'Local connectivity limits each filter to a small receptive field.',
      'Weight sharing applies the same filter at every spatial position, reducing parameters.',
      'Pooling or strided convolutions reduce resolution while deeper stages accumulate broader context.'
    ],
    pitfalls: [
      'A feature map is not an image: each channel records the response of one learned detector.',
      'Stride, padding, and dilation all affect output dimensions and receptive field.',
      'Global relationships can require depth, larger kernels, pooling, or explicit attention.'
    ],
    datasetNotes: 'MNIST is ideal for drawing and inspecting feature maps. For richer visual patterns, move to Fashion-MNIST or CIFAR-10; these introduce clothing categories or color images.',
    trainingNotes: 'Keep the spatial dimensions until the classifier head. A common small-image recipe is Conv → normalization → activation → pooling, repeated for several stages, followed by global average pooling and a linear classifier.',
    demoNote: 'Draw or load a tiny digit-like pattern and apply fixed image-processing kernels. These hand-designed filters illustrate convolution mechanics; learned CNN kernels are optimized from data.',
    references: [
      { title: 'LeCun et al. — Gradient-Based Learning Applied to Document Recognition', url: 'http://yann.lecun.com/exdb/publis/pdf/lecun-01a.pdf', note: 'Classic convolutional network paper' },
      { title: 'PyTorch — Conv2d', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Conv2d.html', note: 'Convolution parameters and tensor shapes' }
    ]
  },
  vit: {
    question: 'What if an image is represented as a sequence of tokens and processed with global self-attention?',
    summary: 'ViT splits an image into fixed-size patches, projects patches into embeddings, adds positional information, and processes the sequence with Transformer encoder blocks.',
    equations: [
      { label: 'Patch count', value: 'N = (H / P) · (W / P)' },
      { label: 'Patch embedding', value: 'xₚ ∈ ℝᴺˣᴰ' },
      { label: 'Scaled dot-product attention', value: 'Attention(Q,K,V) = softmax(QKᵀ / √dₖ)V' }
    ],
    takeaways: [
      'Patchification turns a 2D image grid into a sequence; positional embeddings restore information about where each patch came from.',
      'Self-attention allows every patch token to exchange information with every other patch token in a layer.',
      'The original ViT results relied on large-scale pretraining; data scale and regularization matter.'
    ],
    pitfalls: [
      'For a 224×224 image and 16×16 patches, there are 196 image patches, or 197 tokens after adding [CLS].',
      'Attention cost grows quadratically with the number of tokens in the standard dense formulation.',
      'A plain ViT does not automatically preserve the same local translation bias as a CNN.'
    ],
    datasetNotes: 'ImageNet is the classic large-scale image-classification benchmark associated with the original ViT work. A practical small-scale exercise can use CIFAR-10 or MNIST after adapting input channels and patch sizes.',
    trainingNotes: 'Patch embedding, positional embeddings, Transformer blocks, and a classification head are trained end-to-end. Pretraining or strong augmentation/regularization is especially important when the downstream dataset is small.',
    demoNote: 'The patch grid and attention weights are generated from simple synthetic patch descriptors. They explain tokenization and global mixing; they are not attention maps from a trained ViT.',
    references: [
      { title: 'Dosovitskiy et al. — An Image Is Worth 16×16 Words', url: 'https://arxiv.org/abs/2010.11929', note: 'Original Vision Transformer paper' },
      { title: 'Vaswani et al. — Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762', note: 'Transformer architecture' }
    ]
  },
  bert: {
    question: 'How can a language encoder build contextual representations using both left and right context?',
    summary: 'BERT is an encoder-only Transformer pretrained with masked language modeling. Each visible token can attend to tokens on both sides, so a representation depends on the full input sequence.',
    equations: [
      { label: 'Input representation', value: 'E = E_token + E_position + E_segment' },
      { label: 'Bidirectional attention', value: 'A = softmax(QKᵀ / √dₖ) V' },
      { label: 'Masked-token objective', value: 'L_MLM = −Σₘ log P(xₘ | x₋ₘ)' }
    ],
    takeaways: [
      'BERT uses a bidirectional encoder, not a left-to-right causal mask.',
      'The original pretraining recipe used masked language modeling and next sentence prediction.',
      'Pretraining learns general contextual representations; fine-tuning adds a task head and adapts the model to labeled data.'
    ],
    pitfalls: [
      'BERT is not a text generator in the usual autoregressive sense; its training objective predicts masked tokens.',
      'The [MASK] token is a pretraining device and is not normally present in downstream text.',
      'Tokenization matters: WordPiece can split a visible word into multiple subword tokens.'
    ],
    datasetNotes: 'The original BERT paper describes pretraining on BooksCorpus and English Wikipedia. Fine-tuning datasets depend on the task, such as question answering, sentence classification, or named-entity recognition.',
    trainingNotes: 'Pretraining uses large unlabeled text and a masked-token objective (plus next sentence prediction in the original BERT recipe). Downstream use typically adds a small task-specific head and fine-tunes the encoder.',
    demoNote: 'The sentences and candidate words are hand-authored examples with illustrative scores. No tokenizer, BERT checkpoint, or language-model inference is loaded in this page.',
    references: [
      { title: 'Devlin et al. — BERT: Pre-training of Deep Bidirectional Transformers', url: 'https://arxiv.org/abs/1810.04805', note: 'Original BERT paper' },
      { title: 'Vaswani et al. — Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762', note: 'Transformer encoder foundation' }
    ]
  },
  convnext: {
    question: 'Can a convolutional network adopt useful Transformer-era design choices and remain a ConvNet?',
    summary: 'ConvNeXt modernizes a hierarchical ConvNet: large depthwise kernels, inverted bottlenecks, LayerNorm, GELU, and a streamlined stage design, while retaining convolutional spatial mixing.',
    equations: [
      { label: 'Depthwise convolution', value: 'Y[c] = K[c] * X[c]' },
      { label: 'Inverted bottleneck', value: 'C → 4C → C' },
      { label: 'Residual block', value: 'Y = X + γ · F(LN(X))' }
    ],
    takeaways: [
      'Depthwise convolution mixes spatial information independently per channel; pointwise linear layers mix channels.',
      'LayerNorm and GELU replace several older ConvNet conventions in the block design.',
      'ConvNeXt is still a convolutional network: it does not replace its spatial convolutions with global self-attention.'
    ],
    pitfalls: [
      'A 7×7 depthwise convolution is a kernel, not a 7×7 attention window.',
      'Channel-last layout is commonly used around LayerNorm and the pointwise linear layers in the reference block.',
      'The original ConvNeXt paper progressively modernizes a ResNet design; it is not simply a ViT with convolutions.'
    ],
    datasetNotes: 'The original ConvNeXt study evaluates on ImageNet-1K and also examines ImageNet-22K pretraining, with transfer tasks such as detection and segmentation. A small educational implementation can use CIFAR-10 or a reduced ImageNet-style subset.',
    trainingNotes: 'A full ConvNeXt is hierarchical and substantially larger than the compact block sketch shown here. The reference code illustrates one block; it omits the full stage schedule, downsampling layers, classifier head, and training recipe.',
    demoNote: 'The receptive-field grid compares fixed 3×3 and 7×7 spatial neighborhoods and steps through the modernization ideas. It is a structural illustration, not a learned ConvNeXt activation map.',
    references: [
      { title: 'Liu et al. — A ConvNet for the 2020s', url: 'https://openaccess.thecvf.com/content/CVPR2022/html/Liu_A_ConvNet_for_the_2020s_CVPR_2022_paper.html', note: 'Original ConvNeXt paper (CVPR 2022)' },
      { title: 'Official ConvNeXt implementation', url: 'https://github.com/facebookresearch/ConvNeXt', note: 'Reference code' }
    ]
  }
};
