import mongoose from 'mongoose';

const PraxisSchema = new mongoose.Schema(
  {
    archivedAt: { type: Date, default: null },
    title: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      default: 'Klinik',
    },
    location: {
      type: String,
      required: true,
    },
    services: {
      type: [String],
      default: [],
    },
    workingHours: [
      {
        day: { type: String, required: true },
        open: { type: String },
        close: { type: String },
      },
    ],

    praxis: {
      description: {
        type: String,
      },
      address: [
        {
          street: { type: String, required: true },
          hausNr: { type: String, required: true },
          zip: { type: String, required: true },
          city: { type: String, required: true },
        },
      ],
      contactEmail: {
        type: String,
      },
      contactPhone: {
        type: String,
      },
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

PraxisSchema.index({ archivedAt: 1, createdAt: -1, _id: -1 });
PraxisSchema.index({ archivedAt: 1, title: 1, _id: 1 }, { collation: { locale: 'de', strength: 2 } });
PraxisSchema.index({ archivedAt: 1, 'praxis.address.zip': 1 });
PraxisSchema.index({ 'praxis.user': 1, archivedAt: 1 });

const Praxis = mongoose.model('Praxis', PraxisSchema);

export default Praxis;
