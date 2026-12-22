import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    author: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 800 },
  },
  { timestamps: true }
);

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    hex: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    filterCat: { type: String, required: true, trim: true },
    productType: { type: String, required: true, trim: true },
    sublabel: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    discount: { type: String, default: '' },
    // Stored as isNewArrival internally to avoid colliding with Mongoose's reserved doc.isNew property
    isNewArrival: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    bestseller: { type: Boolean, default: false },
    customisable: { type: Boolean, default: false },
    style: { type: String, default: 'Editorial' },
    spec: { type: String, default: '' },
    sizes: [{ type: String }],
    img: { type: String, required: true },
    colors: [colorSchema],
    desc: { type: String, default: '' },
    printSpec: { type: String, default: '' },
    stock: { type: Number, default: 25, min: 0 },
    reviews: [reviewSchema],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.isNew = Boolean(ret.isNewArrival);
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.isNew = Boolean(ret.isNewArrival);
        delete ret.__v;
        return ret;
      },
    },
  }
);

productSchema.index({ name: 'text', desc: 'text', category: 'text', productType: 'text', style: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;
