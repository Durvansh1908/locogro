import assert from 'assert';

async function testRandomForestExpiry() {
  console.log('--- Testing Random Forest Expiry Prediction Endpoint ---');

  const sampleCsv = `product_name,quantity
Milk Pouch 500ml,40
Curd 400g,24
Bread Loaf,20
Aashirvaad Atta 5kg,15
Tomato,10
Potato,25
Toor Dal 1kg,20`;

  const res = await fetch('http://localhost:5000/api/v1/inventory/predict-expiry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv_text: sampleCsv }),
  });

  const data = await res.json();
  console.log('Status code:', res.status);
  console.log('Success:', data.success);
  console.log('Model file:', data.model_file);
  console.log('Model source:', data.model_source);
  console.log('Cleaning report:', data.cleaning);
  console.log('Predictions count:', data.predictions?.length);
  if (data.predictions?.length > 0) {
    console.log('First prediction:', data.predictions[0]);
  }

  assert(data.success === true, 'Prediction returned success');
  assert(data.model_file === 'shelf_life_model.joblib', 'Used Random Forest model file');
  assert(data.predictions && data.predictions.length > 0, 'Returned predictions');
  console.log('\n🎉 RANDOM FOREST EXPIRY PREDICTION TEST PASSED PERFECTLY!');
}

testRandomForestExpiry().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
