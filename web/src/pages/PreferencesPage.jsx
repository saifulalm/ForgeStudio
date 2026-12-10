import { Box, Typography } from '@mui/material';
import PreferencesForm from '../components/PreferencesForm.jsx';

export default function PreferencesPage() {
  return (
    <Box maxWidth={720}>
      <Typography variant="h4" gutterBottom>
        Pengaturan
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Preferensi pribadi untuk alur kerja studio.
      </Typography>
      <PreferencesForm />
    </Box>
  );
}
